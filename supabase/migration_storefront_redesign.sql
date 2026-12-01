-- Redesign: public storefront configuration and manual availability only.
-- Apply after the existing bootstrap migrations. No catalog or customer reseeding.
begin;
create table if not exists public.storefront_settings (
 id integer primary key check(id=1), config jsonb not null default '{}' check(jsonb_typeof(config)='object'), updated_at timestamptz not null default now()
);
alter table public.storefront_settings enable row level security;
drop policy if exists "public storefront settings" on public.storefront_settings;
create policy "public storefront settings" on public.storefront_settings for select using(true);
drop policy if exists "owner storefront settings" on public.storefront_settings;
create policy "owner storefront settings" on public.storefront_settings for all to authenticated using(public.is_super_admin(auth.uid())) with check(public.is_super_admin(auth.uid()));
grant select on public.storefront_settings to anon, authenticated;
grant insert, update on public.storefront_settings to authenticated;
insert into public.storefront_settings(id) values(1) on conflict do nothing;
-- Keep legacy columns for older deployments/order references; never count units.
update public.variants set stock=null;
create or replace function public.untracked_variant_inventory() returns trigger language plpgsql set search_path=public,pg_temp as $$ begin new.stock:=null;return new;end $$;
drop trigger if exists untracked_variant_inventory on public.variants;
create trigger untracked_variant_inventory before insert or update of stock on public.variants for each row execute function public.untracked_variant_inventory();

create or replace function public.storefront_checkout_hold_stock(p_lines jsonb)
returns jsonb language plpgsql set search_path = public, pg_temp as $$
declare
  line record;
  product products%rowtype;
  variant variants%rowtype;
  holds jsonb := '[]';
begin
  perform id from products where slug in (select x->>'slug' from jsonb_array_elements(p_lines) x) order by id for no key update;
  perform id from variants where id in (select (x->>'variantId')::uuid from jsonb_array_elements(p_lines) x) order by id for update;
  for line in select * from jsonb_to_recordset(p_lines) as x(slug text, "variantId" uuid, qty integer, unit numeric)
  loop
    if line.slug = 'gift' and line.unit = 0 then continue; end if;
    select * into product from products where slug = line.slug and deleted_at is null;
    if not found or product.is_active is false or product.out_of_stock is true then
      raise exception 'Out of stock. Please review your bag.';
    end if;
    if line."variantId" is null then
      if exists (select 1 from variants where product_id = product.id) then raise exception 'Invalid product option.'; end if;
      if product.price <> line.unit then raise exception 'checkout:price'; end if;
      continue;
    end if;
    select * into variant from variants where id = line."variantId" and product_id = product.id;
    if not found or variant.is_active is false then
      raise exception 'Out of stock. Please review your bag.';
    end if;
    if variant.price <> line.unit then raise exception 'checkout:price'; end if;

  end loop;
  return holds;
end $$;

create or replace function public.tap_checkout_begin(
  p_id uuid, p_key_hash text, p_method text, p_merchant text, p_live boolean, p_origin text, p_locale text,
  p_order jsonb, p_lines jsonb, p_context jsonb
) returns public.tap_checkout_attempts language plpgsql security definer set search_path = public, pg_temp as $$
declare
  attempt tap_checkout_attempts%rowtype;
  holds jsonb;
  sample_ids uuid[] := array(select jsonb_array_elements_text(coalesce(p_order->'sample_ids','[]'))::uuid);
  samples_snapshot jsonb := '[]';
  sample_id uuid;
  sample_name text;
  cid uuid;
begin
  perform pg_advisory_xact_lock(hashtextextended(p_id::text, 0));
  select * into attempt from tap_checkout_attempts where id = p_id;
  if found then
    if attempt.key_hash <> p_key_hash then raise exception 'Invalid payment attempt.'; end if;
    return attempt;
  end if;

  perform storefront_checkout_referral(p_order);
  holds := storefront_checkout_hold_stock(p_lines);
  cid := storefront_checkout_coupon(p_order->>'coupon_code', (p_order->>'user_id')::uuid);
  if cardinality(sample_ids) > 0 then
    if cardinality(sample_ids) > (select coalesce(max(allowance),0) from sample_tiers where min_subtotal <= (p_order->>'subtotal')::numeric)
       or cardinality(sample_ids) <> (select count(distinct s) from unnest(sample_ids) s) then
      raise exception 'Invalid sample allowance. Please review your selections.';
    end if;
    for sample_id in select unnest(sample_ids) order by 1 loop
      select name into sample_name from samples where id = sample_id and active for key share;
      if not found then raise exception 'A selected sample is unavailable. Please choose another.'; end if;
      samples_snapshot := samples_snapshot || jsonb_build_array(jsonb_build_object('id', sample_id, 'slug', 'sample', 'title', 'Sample — ' || sample_name, 'qty', 1, 'unit', 0));
    end loop;
  end if;
  insert into tap_checkout_attempts(id,key_hash,method,merchant_id,live_mode,origin,locale,order_data,lines,stock_holds,sample_lines,coupon_id,context)
    values(p_id,p_key_hash,p_method,p_merchant,p_live,p_origin,p_locale,p_order,p_lines,holds,samples_snapshot,cid,p_context)
    returning * into attempt;
  return attempt;
end $$;

create or replace function public.tap_checkout_update(p_id uuid, p_charge text, p_state text, p_url text default null)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  attempt tap_checkout_attempts%rowtype;
  saved jsonb;
  hold record;
begin
  select * into strict attempt from tap_checkout_attempts where id = p_id for update;
  if attempt.charge_id is not null and attempt.charge_id is distinct from p_charge then raise exception 'Tap charge mismatch'; end if;
  if attempt.state <> 'pending' then
    return jsonb_build_object('state', attempt.state, 'order_id', attempt.order_id, 'created', false);
  end if;

  if p_state = 'pending' then
    update tap_checkout_attempts set charge_id = p_charge, payment_url = coalesce(p_url, payment_url) where id = p_id;
    return jsonb_build_object('state', 'pending', 'created', false);
  end if;
  if p_state = 'paid' and p_charge is not null then
    update tap_checkout_attempts set charge_id = p_charge where id = p_id;
    saved := storefront_checkout_commit(attempt.order_data || jsonb_build_object('tap_charge_id', p_charge, 'payment_status', 'paid'), attempt.lines, attempt.sample_lines);
  elsif p_state = 'failed' then
    null; -- Manual availability has no inventory holds to release.
  else
    raise exception 'Invalid Tap state';
  end if;

  update tap_checkout_attempts set state = p_state, charge_id = p_charge, order_id = (saved->>'id')::uuid,
    coupon_id = null, payment_url = null, order_data = '{}', lines = '[]', stock_holds = '[]', sample_lines = '[]', context = '{}'
    where id = p_id;
  return jsonb_build_object('state', p_state, 'order_id', saved->>'id', 'created', saved is not null);
end $$;

create or replace function reserve_order_samples() returns trigger language plpgsql security definer set search_path=public as $$
declare allowed integer; sid uuid; item samples%rowtype;
begin
 if cardinality(new.sample_ids)=0 then return new; end if;
 select coalesce(max(allowance),0) into allowed from sample_tiers where min_subtotal<=new.subtotal;
 if cardinality(new.sample_ids)>allowed or cardinality(new.sample_ids)<>(select count(distinct x) from unnest(new.sample_ids) x) then raise exception 'Invalid sample allowance. Please review your selections.'; end if;
 for sid in select unnest(new.sample_ids) order by 1 loop
 select * into item from samples where id=sid and active for key share;
 if not found then raise exception 'A selected sample is unavailable. Please choose another.'; end if;
 insert into order_items(order_id,product_slug,title,qty,unit_price) values(new.id,'sample', 'Sample — '||item.name,1,0);
 end loop;return new;
end $$;

create or replace function public.decrement_stock(p_variant_id uuid,p_qty integer)
returns void language plpgsql security definer set search_path=public,pg_temp as $$
begin
 if p_qty is null or p_qty<1 then raise exception 'Invalid quantity';end if;
 if not exists(select 1 from variants v join products p on p.id=v.product_id where v.id=p_variant_id and v.is_active is not false and p.is_active is not false and p.deleted_at is null and p.out_of_stock is not true) then raise exception 'Out of stock';end if;
end $$;
revoke all on function public.storefront_checkout_hold_stock(jsonb), public.decrement_stock(uuid,integer) from public, anon, authenticated;
grant execute on function public.decrement_stock(uuid,integer) to service_role;
commit;
