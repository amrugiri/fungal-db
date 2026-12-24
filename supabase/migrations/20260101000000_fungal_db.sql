-- Fungal DB: the published copy of research/. Only verified values are ever loaded here.
create table public.species (
  slug text primary key,
  name text not null unique,
  kind text not null check (kind in ('macroscopic', 'microscopic')),
  ladder jsonb not null default '{}',
  shape jsonb,
  loaded_at timestamptz not null default now()
);

create table public.sources (
  id text primary key,
  kind text not null check (kind in ('journal', 'review', 'regulatory', 'catalogue', 'product_page', 'taxonomy_db')),
  authors text not null,
  year int,
  title text not null,
  venue text,
  doi text,
  url text,
  funding text,
  retraction text not null default 'none' check (retraction in ('none', 'corrected'))
);

-- One table from one source, on one material and one basis.
create table public.measurement_sets (
  id text primary key,
  species text not null references public.species on delete cascade,
  source text not null references public.sources,
  kind text not null check (kind in ('composition', 'amino_acids', 'protein_quality', 'sensory_panel', 'texture', 'taste_compounds', 'dimensions')),
  material text not null,
  basis text not null,
  locator text not null,
  record jsonb not null default '{}'
);
create index on public.measurement_sets (species, kind);
create index on public.measurement_sets (source);

create table public.measurements (
  set_id text not null references public.measurement_sets on delete cascade,
  key text not null,
  position int not null,
  value numeric,
  min numeric,
  max numeric,
  sd numeric,
  text text,
  unit text not null default '',
  quote text not null,
  primary key (set_id, key),
  check (value is not null or (min is not null and max is not null) or text is not null)
);
create index on public.measurements (key);

create table public.facts (
  id text primary key,
  species text not null references public.species on delete cascade,
  source text not null references public.sources,
  field text not null,
  value text not null,
  record jsonb not null default '{}',
  quote text not null,
  locator text
);
create index on public.facts (species, field);
create index on public.facts (source);

create table public.images (
  file text primary key,
  species text not null references public.species on delete cascade,
  role text not null check (role in ('hero', 'cross_section', 'detail')),
  what text not null,
  taxon_as_named text,
  creator text not null,
  licence text not null,
  licence_url text,
  source_page text not null,
  width int,
  height int
);
create index on public.images (species);

-- Anyone may read. Nobody may write from the site: there are no write policies, and the grants are read-only.
do $$ declare t text; begin
  foreach t in array array['species', 'sources', 'measurement_sets', 'measurements', 'facts', 'images'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "public read" on public.%I for select to anon, authenticated using (true)', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select on public.%I to anon, authenticated', t);
    execute format('grant all on public.%I to service_role', t);
  end loop;
end $$;

-- Replace one species in a single transaction, so readers never see half of it.
create function public.replace_species(p jsonb) returns void
language plpgsql security invoker set search_path = '' as $$
begin
  delete from public.species where slug = p->>'slug';
  insert into public.species (slug, name, kind, ladder, shape)
    values (p->>'slug', p->>'name', p->>'kind', p->'ladder', nullif(p->'shape', 'null'));
  insert into public.sources
    select s->>'id', s->>'kind', s->>'authors', (s->>'year')::int, s->>'title', s->>'venue', s->>'doi', s->>'url', s->>'funding', s->>'retraction'
    from jsonb_array_elements(p->'sources') s
    on conflict (id) do update set kind = excluded.kind, authors = excluded.authors, year = excluded.year, title = excluded.title,
      venue = excluded.venue, doi = excluded.doi, url = excluded.url, funding = excluded.funding, retraction = excluded.retraction;
  insert into public.measurement_sets
    select (p->>'slug') || ':' || (x->>'id'), p->>'slug', x->>'source', x->>'kind', x->>'material', x->>'basis', x->>'locator', coalesce(x->'record', '{}')
    from jsonb_array_elements(p->'sets') x;
  insert into public.measurements
    select (p->>'slug') || ':' || (x->>'id'), r->>'key', n::int, (r->>'value')::numeric, (r->>'min')::numeric, (r->>'max')::numeric, (r->>'sd')::numeric, r->>'text', coalesce(r->>'unit', ''), r->>'quote'
    from jsonb_array_elements(p->'sets') x, jsonb_array_elements(x->'rows') with ordinality as t(r, n);
  insert into public.facts
    select (p->>'slug') || ':' || (f->>'id'), p->>'slug', f->>'source', f->>'field', f->>'value', coalesce(f->'record', '{}'), f->>'quote', f->>'locator'
    from jsonb_array_elements(p->'facts') f;
  insert into public.images
    select i->>'file', p->>'slug', i->>'role', i->>'what', i->>'taxon_as_named', i->>'creator', i->>'licence', i->>'licence_url', i->>'source_page', (i->>'width')::int, (i->>'height')::int
    from jsonb_array_elements(coalesce(p->'images', '[]')) i;
  delete from public.sources s where not exists (select 1 from public.measurement_sets m where m.source = s.id)
    and not exists (select 1 from public.facts f where f.source = s.id);
end $$;
revoke all on function public.replace_species(jsonb) from public, anon, authenticated;
grant execute on function public.replace_species(jsonb) to service_role;
