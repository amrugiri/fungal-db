-- 3D scans of real specimens, with everything CC BY asks for: maker, title, link, licence and our changes.
create table public.scans (
  file text primary key,
  species text not null references public.species on delete cascade,
  title text not null,
  creator text not null check (creator <> ''),
  creator_url text,
  published date not null,
  site text not null,
  source_page text not null,
  licence text not null check (licence ~ '^(CC0|CC BY(-SA)?( [0-9]\.[0-9])?$|Public domain)'),
  licence_url text not null,
  method text not null,
  taxon_as_named text not null,
  taxon_basis text,
  changes text not null,
  accessed date not null,
  up numeric[] not null check (array_length(up, 1) = 3)
);
create index on public.scans (species);
alter table public.scans enable row level security;
create policy "public read" on public.scans for select to anon, authenticated using (true);
revoke all on public.scans from anon, authenticated;
grant select on public.scans to anon, authenticated;
grant all on public.scans to service_role;

-- Pictures must carry a full, open credit too.
alter table public.images alter column licence_url set not null;
alter table public.images add constraint images_credit check (creator <> '' and licence ~ '^(CC0|CC BY(-SA)?( [0-9]\.[0-9])?$|Public domain)');

-- replace_species keeps its body; scans are loaded in the same transaction by this wrapper.
alter function public.replace_species(jsonb) rename to replace_species_core;
create function public.replace_species(p jsonb) returns void
language plpgsql security invoker set search_path = '' as $$
begin
  perform public.replace_species_core(p);
  insert into public.scans (file, species, title, creator, creator_url, published, site, source_page, licence, licence_url, method, taxon_as_named, taxon_basis, changes, accessed, up)
    select x->>'file', p->>'slug', x->>'title', x->>'creator', x->>'creator_url', (x->>'published')::date, x->>'site', x->>'source_page', x->>'licence', x->>'licence_url', x->>'method', x->>'taxon_as_named', x->>'taxon_basis', x->>'changes', (x->>'accessed')::date,
      (select array_agg(v::numeric order by n) from jsonb_array_elements_text(x->'up') with ordinality as u(v, n))
    from jsonb_array_elements(coalesce(p->'scans', '[]')) x;
end $$;
revoke all on function public.replace_species(jsonb), public.replace_species_core(jsonb) from public, anon, authenticated;
grant execute on function public.replace_species(jsonb), public.replace_species_core(jsonb) to service_role;
