begin;
alter table public.products add column if not exists gender text check (gender in ('unisex','female','male'));
alter table public.variants add column if not exists quantity_value numeric check (quantity_value > 0 and quantity_value <= 100000);
alter table public.variants add column if not exists quantity_unit text not null default 'ml' check (quantity_unit in ('ml','gm'));
update public.variants set quantity_value=capacity_ml where quantity_value is null and capacity_ml is not null;
update public.variants set quantity_value=(regexp_match(title,'(?i)([0-9]+(?:\.[0-9]+)?)\s*(?:gm|g)\M'))[1]::numeric, quantity_unit='gm'
where quantity_value is null and title ~* '[0-9]+\s*(gm|g)\M';
alter table public.variants drop constraint if exists variant_concentration_valid;
alter table public.variants drop constraint if exists variant_concentration_length;
alter table public.variants add constraint variant_concentration_length check (concentration is null or length(trim(concentration)) between 1 and 80);
create table if not exists public.product_concentrations (name text primary key check (length(trim(name)) between 1 and 80));
insert into public.product_concentrations(name) values ('Eau Fraîche'),('Eau de Cologne'),('Eau de Toilette'),('Eau de Parfum'),('Extrait de Parfum') on conflict do nothing;
insert into public.product_concentrations(name) select distinct concentration from public.variants where concentration is not null on conflict do nothing;
alter table public.product_concentrations enable row level security;
drop policy if exists concentration_read on public.product_concentrations;
create policy concentration_read on public.product_concentrations for select to anon,authenticated using (true);
drop policy if exists concentration_admin on public.product_concentrations;
create policy concentration_admin on public.product_concentrations for all to authenticated using (exists(select 1 from public.profiles where id=auth.uid() and role='super_admin')) with check (exists(select 1 from public.profiles where id=auth.uid() and role='super_admin'));
grant select on public.product_concentrations to anon,authenticated;
grant insert,update,delete on public.product_concentrations to authenticated;
-- Preserve legacy duplicate options. Structured new options are checked by the admin action;
-- the existing ml uniqueness index remains an additional database safeguard.
commit;
