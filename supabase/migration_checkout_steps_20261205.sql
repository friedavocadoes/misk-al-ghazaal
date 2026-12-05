-- Checkout preferences are part of the atomic order snapshot for COD and online payments.
begin;
alter table public.orders add column if not exists address_line text;
alter table public.orders add column if not exists address_building text;
alter table public.orders add column if not exists address_flat text check (length(address_flat)<=120);
alter table public.orders add column if not exists delivery_time_window text;
alter table public.orders add column if not exists delivery_time_label text;
alter table public.orders add column if not exists delivery_time_label_ar text;
alter table public.orders add column if not exists is_gift boolean not null default false;
alter table public.orders add column if not exists gift_message text check (length(gift_message)<=240);
alter table public.orders add column if not exists gift_hide_prices boolean not null default false;
create or replace function public.storefront_checkout_commit(p_order jsonb, p_lines jsonb, p_samples jsonb default null)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  draft orders := jsonb_populate_record(null::orders, p_order);
  oid uuid;
  ono text;
begin
  if p_samples is null then
    perform storefront_checkout_referral(p_order);
    perform storefront_checkout_hold_stock(p_lines);
  elsif draft.user_id is not null then
    perform id from profiles where id = draft.user_id for key share;
    if not found then draft.user_id := null; end if;
  end if;
  -- Serialize inventory and lifetime sales with the same lock order as reservations.
  perform id from products where slug in (select x->>'slug' from jsonb_array_elements(p_lines) x) order by id for no key update;
  insert into orders (
    order_no, customer_name, phone, email, address, city, emirate, notes, subtotal, shipping, discount, total,
    coupon_code, referral_code, user_id, country_code, state_name, postcode, address_label, delivery_lat, delivery_lng,
    whatsapp_opt_in, checkout_terms_version, payment_method, payment_status, tap_charge_id, sample_ids,
    address_line,address_building,address_flat,delivery_time_window,delivery_time_label,delivery_time_label_ar,is_gift,gift_message,gift_hide_prices
  ) values (
    '', draft.customer_name, draft.phone, draft.email, draft.address, draft.city, draft.emirate, draft.notes,
    draft.subtotal, draft.shipping, draft.discount, draft.total, draft.coupon_code, draft.referral_code, draft.user_id,
    draft.country_code, draft.state_name, draft.postcode, draft.address_label, draft.delivery_lat, draft.delivery_lng,
    coalesce(draft.whatsapp_opt_in,false), draft.checkout_terms_version, draft.payment_method, coalesce(draft.payment_status,'pending'),
    draft.tap_charge_id, case when p_samples is null then coalesce(draft.sample_ids,'{}') else '{}' end,
    draft.address_line,draft.address_building,draft.address_flat,draft.delivery_time_window,draft.delivery_time_label,draft.delivery_time_label_ar,
    coalesce(draft.is_gift,false),case when draft.is_gift then draft.gift_message else null end,coalesce(draft.is_gift,false) and coalesce(draft.gift_hide_prices,false)
  ) returning id, order_no into oid, ono;

  if p_samples is not null then
    -- Samples were reserved before leaving for Tap. Record the snapshot without
    -- running the insert trigger a second time.
    update orders set sample_ids = coalesce(draft.sample_ids,'{}') where id = oid;
  end if;
  insert into order_items(order_id, product_slug, variant_id, title, qty, unit_price)
    select oid, slug, "variantId", title, qty, unit
    from jsonb_to_recordset(p_lines || coalesce(p_samples,'[]')) as x(slug text, "variantId" uuid, title text, qty integer, unit numeric);
  insert into order_status_history(order_id, to_status) values(oid, 'new');
  update products p set sales_count = coalesce(p.sales_count,0) + sold.qty
    from (select x->>'slug' as slug, sum((x->>'qty')::int) as qty from jsonb_array_elements(p_lines) x group by 1) sold
    where p.slug = sold.slug and sold.slug <> 'gift';
  return jsonb_build_object('id', oid, 'order_no', ono);
end $$;
revoke all on function public.storefront_checkout_commit(jsonb,jsonb,jsonb) from public,anon,authenticated;
grant execute on function public.storefront_checkout_commit(jsonb,jsonb,jsonb) to service_role;
create or replace function public.checkout_flow_ready() returns boolean language sql stable as $$select true$$;
revoke all on function public.checkout_flow_ready() from public,anon,authenticated;
grant execute on function public.checkout_flow_ready() to service_role;
commit;
