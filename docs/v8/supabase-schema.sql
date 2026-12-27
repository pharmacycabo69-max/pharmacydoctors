-- SUPERSEDED 2026-12-26: do not apply. The owner chose the central inventory (Pharmacy Inventory Core, /tienda/)
-- as the only product source; the V8 catalog API that would have read this table was removed.
-- PharmacyDoctors V8: catalog table for Supabase (NOT applied; run it only after the owner approves the project).
-- The site reads it through api/_lib/inventory.mjs with the anon key, read-only. No prices, no patient data.

create table if not exists public.pharmacy_items (
  id           bigint generated always as identity primary key,
  sku          text unique,                      -- RMC/Nadro code when the feed is connected
  category     text not null check (category in ('pain','cold','stomach','allergy','motion','hydration','sun','aftersun',
                 'firstaid','baby','women','personal','eye','travel','skin','equipment')),
  name_en      text not null,
  name_es      text not null,
  aliases      text[] not null default '{}',     -- brands and common names: tylenol, pepto, electrolit…
  rx_required  boolean not null default false,   -- prescription items are never public
  available    boolean,                          -- null = unknown; the team still confirms every order
  active       boolean not null default true,
  updated_at   timestamptz not null default now()
);

alter table public.pharmacy_items enable row level security;

-- The public (anon) key can read only active, non-prescription rows.
create policy "public reads active OTC items" on public.pharmacy_items
  for select to anon using (active and not rx_required);

-- Writes only with the service role (RMC sync job), never from the browser.
