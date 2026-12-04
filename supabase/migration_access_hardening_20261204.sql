-- Apply after the migrations in bootstrap-order.json, BEFORE deploying this release.
-- No customer rows are deleted or roles changed. Repeatable privilege hardening.
begin;

-- RLS restricts rows, not columns. The old own-profile UPDATE policy also allowed role edits.
revoke create on schema public from public, anon, authenticated;
revoke insert, delete, update on public.profiles from public, anon, authenticated;
do $$ declare field text; begin
 for field in select column_name from information_schema.columns
  where table_schema='public' and table_name='profiles'
  and column_name in ('full_name','phone','default_address','avatar_url','cart','wishlist','promo_opt_in','order_updates_opt_in')
 loop execute format('grant update (%I) on public.profiles to authenticated',field); end loop;
end $$;
create or replace function public.guard_profile_security_fields() returns trigger
language plpgsql set search_path='' as $$
begin
 if current_user in ('anon','authenticated') and
   (to_jsonb(new) - array['full_name','phone','default_address','avatar_url','cart','wishlist','promo_opt_in','order_updates_opt_in'])
   is distinct from
   (to_jsonb(old) - array['full_name','phone','default_address','avatar_url','cart','wishlist','promo_opt_in','order_updates_opt_in'])
 then raise exception 'Protected profile fields' using errcode='42501'; end if;
 return new;
end $$;
drop trigger if exists guard_profile_security_fields on public.profiles;
create trigger guard_profile_security_fields before update on public.profiles
for each row execute function public.guard_profile_security_fields();
drop policy if exists "users read own profile" on public.profiles;
create policy "users read own profile" on public.profiles for select to authenticated
using (auth.uid()=id or public.is_super_admin(auth.uid()));

-- Lead-sync triggers use profile email. Keep that trusted mirror aligned with Auth,
-- including legacy tampering/stale email changes, so own-profile edits cannot affect another lead.
create or replace function public.sync_verified_profile_email() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 update public.profiles set email=coalesce(lower(trim(new.email)),'') where id=new.id and email is distinct from coalesce(lower(trim(new.email)),'');
 return new;
end $$;
drop trigger if exists sync_verified_profile_email on auth.users;
create trigger sync_verified_profile_email after update of email on auth.users
for each row execute function public.sync_verified_profile_email();
update public.profiles p set email=coalesce(lower(trim(u.email)),'') from auth.users u
where p.id=u.id and p.email is distinct from coalesce(lower(trim(u.email)),'');

-- Explicit grants: an exposed SECURITY DEFINER function must never inherit PUBLIC EXECUTE.
-- Retain only audited RLS predicates and RPCs that verify auth.uid() internally.
do $$ declare f record; begin
 for f in select p.oid::regprocedure as signature,p.proname from pg_proc p
  join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.prosecdef
 loop
  execute format('revoke all on function %s from public, anon, authenticated',f.signature);
  execute format('grant execute on function %s to service_role',f.signature);
  if f.proname in ('is_staff','is_super_admin') then
   execute format('grant execute on function %s to anon, authenticated',f.signature);
  elsif f.proname in ('assign_retail_store','reorder_banners','delete_shopper_address') then
   execute format('grant execute on function %s to authenticated',f.signature);
  end if;
 end loop;
end $$;
alter default privileges in schema public revoke execute on functions from public;

-- Legacy browser token cookies must not claim a guest order for an unrelated account.
create or replace function public.claim_browser_orders(p_user uuid,p_tokens text[]) returns integer
language sql security definer set search_path='' as $$ select 0; $$;
revoke all on function public.claim_browser_orders(uuid,text[]) from public,anon,authenticated;
grant execute on function public.claim_browser_orders(uuid,text[]) to service_role;

-- Prevent cross-account manipulation of an already-associated WhatsApp contact.
create or replace function public.whatsapp_save_preferences(p_user uuid,p_phone text,p_orders boolean,p_marketing boolean) returns void
language plpgsql security definer set search_path=public,pg_temp as $$
declare previous text;
begin
 perform 1 from profiles where id=p_user and role='customer' for update;
 if not found then raise exception 'Forbidden';end if;
 perform pg_advisory_xact_lock(hashtextextended(p_phone,0));
 if exists(select 1 from whatsapp_accounts where phone=p_phone and user_id<>p_user) then
  raise exception 'Phone is associated with another account'; end if;
 select phone into previous from whatsapp_accounts where user_id=p_user;
 if exists(select 1 from whatsapp_contacts where phone=p_phone) and previous is distinct from p_phone then
  raise exception 'Existing contact requires owner verification by support'; end if;
 if previous is not null and previous<>p_phone then
  update whatsapp_contacts set orders_opt_in=false,marketing_opt_in=false,stopped_at=now() where phone=previous;
 end if;
 perform whatsapp_consent(p_phone,p_orders,p_marketing,'account');
 insert into whatsapp_accounts(user_id,phone) values(p_user,p_phone) on conflict(user_id) do update set phone=excluded.phone;
end $$;
revoke all on function public.whatsapp_save_preferences(uuid,text,boolean,boolean) from public,anon,authenticated;
grant execute on function public.whatsapp_save_preferences(uuid,text,boolean,boolean) to service_role;

-- Email ownership cannot authorize a fallback, self-entered phone belonging to somebody else.
-- The app supplies the verified session ID; this RPC is never executable by browser roles.
create or replace function public.save_owned_communication_preferences(
 p_actor uuid,p_token text,p_email_promo boolean,p_wa_orders boolean,p_wa_promo boolean
) returns void language plpgsql security definer set search_path='' as $$
declare target_email text; verified_email text; owned_phone text;
begin
 if public.is_super_admin(p_actor) then
  perform public.save_communication_preferences(p_token,p_email_promo,p_wa_orders,p_wa_promo);return;
 end if;
 select lower(trim(email)) into verified_email from auth.users where id=p_actor and email_confirmed_at is not null;
 if verified_email is null then raise exception 'Forbidden' using errcode='42501';end if;
 perform 1 from public.profiles where id=p_actor for update;
 if not found then raise exception 'Forbidden' using errcode='42501';end if;
 select email into target_email from public.customer_leads where preference_token=p_token for update;
 if target_email is null or lower(trim(target_email))<>verified_email then raise exception 'Forbidden' using errcode='42501';end if;
 update public.customer_leads set marketing_email=p_email_promo,unsubscribed_at=case when p_email_promo then null else now() end,updated_at=now() where preference_token=p_token;
 update public.profiles set promo_opt_in=p_email_promo,order_updates_opt_in=true where id=p_actor and role='customer' and (promo_opt_in is distinct from p_email_promo or order_updates_opt_in is distinct from true);
 select phone into owned_phone from public.whatsapp_accounts where user_id=p_actor;
 if owned_phone is not null then
  perform pg_advisory_xact_lock(hashtextextended(owned_phone,0));
  if exists(select 1 from public.whatsapp_accounts where phone=owned_phone and user_id<>p_actor) then raise exception 'Ambiguous contact ownership' using errcode='42501';end if;
  perform public.whatsapp_consent(owned_phone,p_wa_orders,p_wa_promo,'account');
 end if;
end $$;
revoke all on function public.save_owned_communication_preferences(uuid,text,boolean,boolean,boolean) from public,anon,authenticated;
grant execute on function public.save_owned_communication_preferences(uuid,text,boolean,boolean,boolean) to service_role;

-- Public catalog queries must not expose paused/bin rows through direct REST calls.
-- Keep the existing super-admin FOR ALL policies for the catalog editor.
do $$ begin
 if to_regclass('public.products') is not null then
  drop policy if exists "public read products" on public.products;
  create policy "public read products" on public.products for select using(is_active and deleted_at is null);
  drop policy if exists "public read variants" on public.variants;
  create policy "public read variants" on public.variants for select using(is_active and exists(select 1 from public.products p where p.id=product_id and p.is_active and p.deleted_at is null));
  drop policy if exists "public read product_collections" on public.product_collections;
  create policy "public read product_collections" on public.product_collections for select using(exists(select 1 from public.products p where p.id=product_id and p.is_active and p.deleted_at is null));
 end if;
 if to_regclass('public.collections') is not null then
  drop policy if exists "public read collections" on public.collections;
  create policy "public read collections" on public.collections for select using(deleted_at is null);
 end if;
 if to_regclass('public.articles') is not null then
  drop policy if exists "public read articles" on public.articles;
  create policy "public read articles" on public.articles for select using(deleted_at is null);
 end if;
 if to_regclass('public.notes') is not null then
  drop policy if exists "public read notes" on public.notes;
  create policy "public read notes" on public.notes for select using(is_active);
 end if;
 if to_regclass('public.reviews') is not null then
  -- The authenticated review API handles writes and always resets moderation.
  -- Direct own-row UPDATE previously allowed setting approved=true.
  revoke insert, update, delete on public.reviews from public, anon, authenticated;
 end if;
end $$;

-- Customer/admin operational data stays behind service endpoints or authenticated RLS.
do $$ declare t text; begin
 for t in select tablename from pg_tables where schemaname='public' and
  (tablename ~ '^(analytics_|admin_|customer_leads$|contact_messages$|whatsapp_|telegram_|email_|tap_|order_access_links$)' or tablename in ('profiles','orders','order_items','order_status_history','shopper_addresses'))
 loop execute format('revoke all on table public.%I from public, anon',t); end loop;
 for t in select viewname from pg_views where schemaname='public' and
  viewname ~ '^(analytics_|admin_|marketing_lead_)'
 loop execute format('revoke all on table public.%I from public, anon',t); end loop;
end $$;
commit;
