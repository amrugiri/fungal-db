-- What visitors send through the contribute form. Nobody can read or write these tables directly:
-- visitors can only call contribute(), and the admin functions need the admin key.
create table public.contributions (
  id uuid primary key default gen_random_uuid(),
  sent_at timestamptz not null default now(),
  name text not null check (length(name) between 1 and 200),
  email text not null check (length(email) between 3 and 200),
  species text not null check (length(species) between 1 and 200),
  source jsonb not null default '[]',
  entries jsonb not null default '[]',
  note text not null default '' check (length(note) <= 5000),
  status text not null default 'new' check (status in ('new', 'accepted', 'declined')),
  admin_note text not null default '',
  decided_at timestamptz
);
create index on public.contributions (sent_at desc);
create table public.contribution_files (
  id uuid primary key default gen_random_uuid(),
  contribution uuid not null references public.contributions on delete cascade,
  name text not null check (length(name) between 1 and 200),
  type text not null check (type in ('image/jpeg', 'image/png', 'image/webp', 'application/pdf')),
  data bytea not null
);
create index on public.contribution_files (contribution);
create table public.admin_key (only_one boolean primary key default true check (only_one), hash text not null);
create table public.admin_tries (who text not null, at timestamptz not null default now());
create index on public.admin_tries (who, at);

do $$ declare t text; begin
  foreach t in array array['contributions', 'contribution_files', 'admin_key', 'admin_tries'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from public, anon, authenticated', t);
    execute format('grant all on public.%I to service_role', t);
  end loop;
end $$;

-- The one door for visitors. It checks sizes itself, because anyone can call it without the form, and slows floods.
create function public.contribute(p jsonb, files jsonb default '[]') returns uuid
language plpgsql security definer set search_path = '' as $$
declare made uuid;
begin
  if (select count(*) from public.contributions where sent_at > now() - interval '1 hour') >= 40 then raise exception 'busy'; end if;
  if length(p::text) > 200000 or jsonb_typeof(p->'entries') is distinct from 'array' or jsonb_typeof(p->'source') is distinct from 'array'
    or jsonb_typeof(files) is distinct from 'array' or jsonb_array_length(files) > 4 or length(files::text) > 4300000 then raise exception 'too large or malformed'; end if;
  if jsonb_array_length(files) > 0 and (select coalesce(sum(octet_length(data)), 0) from public.contribution_files) > 150000000 then raise exception 'busy'; end if;
  insert into public.contributions (name, email, species, source, entries, note)
    values (p->>'name', p->>'email', p->>'species', p->'source', p->'entries', coalesce(p->>'note', '')) returning id into made;
  insert into public.contribution_files (contribution, name, type, data)
    select made, left(f->>'name', 200), f->>'type', decode(f->>'data', 'base64') from jsonb_array_elements(files) f;
  return made;
end $$;

create function public.admin_check(k text) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.admin_key where hash = encode(sha256(convert_to(k, 'utf8')), 'hex')) then raise exception 'not allowed' using errcode = '42501'; end if;
end $$;
create function public.admin_list(k text) returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  perform public.admin_check(k);
  return (select coalesce(jsonb_agg(to_jsonb(c) || jsonb_build_object('files', (select coalesce(jsonb_agg(jsonb_build_object('id', f.id, 'name', f.name, 'bytes', octet_length(f.data))), '[]') from public.contribution_files f where f.contribution = c.id)) order by c.sent_at desc), '[]') from public.contributions c);
end $$;
create function public.admin_file(k text, file uuid) returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  perform public.admin_check(k);
  return (select jsonb_build_object('name', name, 'type', type, 'data', encode(data, 'base64')) from public.contribution_files where id = file);
end $$;
create function public.admin_decide(k text, which uuid, to_status text, say text) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform public.admin_check(k);
  update public.contributions set status = to_status, admin_note = left(say, 5000), decided_at = case when to_status = 'new' then null else now() end where id = which;
end $$;
create function public.admin_delete(k text, which uuid) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform public.admin_check(k); delete from public.contributions where id = which;
end $$;
-- Counts a sign-in try. False once one address has used ten, or everyone together two hundred, in fifteen minutes.
create function public.admin_try(k text, who_hash text) returns boolean language plpgsql security definer set search_path = '' as $$
declare fine boolean;
begin
  perform public.admin_check(k);
  delete from public.admin_tries where at < now() - interval '15 minutes';
  select count(*) filter (where who = who_hash) < 10 and count(*) < 200 into fine from public.admin_tries;
  if fine then insert into public.admin_tries (who) values (left(who_hash, 64)); end if;
  return fine;
end $$;
revoke all on function public.contribute(jsonb, jsonb), public.admin_check(text), public.admin_list(text), public.admin_file(text, uuid), public.admin_decide(text, uuid, text, text), public.admin_delete(text, uuid), public.admin_try(text, text) from public, anon, authenticated;
grant execute on function public.contribute(jsonb, jsonb), public.admin_list(text), public.admin_file(text, uuid), public.admin_decide(text, uuid, text, text), public.admin_delete(text, uuid), public.admin_try(text, text) to anon, service_role;
