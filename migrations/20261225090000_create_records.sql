-- A record is one worker's folder. The worker has a secret link that can add papers and delete,
-- and can give family a second link that can only read. The database keeps just the SHA-256 of
-- each, so a copy of the database opens nothing.
create table public.records (
  id          uuid primary key default gen_random_uuid(),
  secret_hash text not null unique check (secret_hash ~ '^[0-9a-f]{64}$'),
  view_hash   text not null unique check (view_hash ~ '^[0-9a-f]{64}$'),
  created_at  timestamptz not null default now()
);

-- A paper is a promise or a contract, as terms and the words they came from. Photos are never stored.
create table public.papers (
  id          bigint generated always as identity primary key,
  record_id   uuid not null references public.records(id) on delete cascade,
  kind        text not null check (kind in ('promise', 'contract')),
  terms       jsonb not null check (jsonb_typeof(terms) = 'object' and pg_column_size(terms) < 40000),
  source_hash text check (source_hash ~ '^[0-9a-f]{64}$'),
  created_at  timestamptz not null default clock_timestamp(),
  prev_seal   text not null,
  seal        text not null
);
create index papers_record_idx on public.papers (record_id, id);
-- The first promise is the one that counts, so there is only ever one.
create unique index papers_one_promise_idx on public.papers (record_id) where kind = 'promise';

-- Photos read per day, per visitor and in total, so a public page cannot run up a bill.
create table public.reading_counts (
  day    date not null,
  bucket text not null check (length(bucket) <= 64),
  used   integer not null default 0,
  primary key (day, bucket)
);

-- No grants and no policies for anon or authenticated: browsers never reach these tables.
alter table public.records enable row level security;
alter table public.papers enable row level security;
alter table public.reading_counts enable row level security;

-- Sealed means sealed, also for us: a saved paper cannot be edited, only deleted with its folder.
create function public.refuse_paper_update() returns trigger language plpgsql set search_path = '' as $$
begin
  raise exception 'A saved paper cannot be changed' using errcode = 'WV001';
end $$;
create trigger papers_no_update before update on public.papers
  for each row execute function public.refuse_paper_update();

create function public.paper_seal(prev text, kind text, terms jsonb, source_hash text, at timestamptz)
returns text language sql immutable set search_path = '' as $$
  select encode(sha256(convert_to(
    concat_ws(E'\n', prev, kind, terms::text, coalesce(source_hash, ''), extract(epoch from at)::text), 'UTF8')), 'hex')
$$;

-- Saves a promise (and opens the folder) or adds a contract to it.
create function public.save_paper(p_secret_hash text, p_view_hash text, p_kind text, p_terms jsonb, p_source_hash text)
returns jsonb language plpgsql set search_path = '' as $$
declare
  rec  public.records;
  prev text;
  at   timestamptz := clock_timestamp();
  s    text;
begin
  if p_kind = 'promise' then
    insert into public.records (secret_hash, view_hash) values (p_secret_hash, p_view_hash) returning * into rec;
  else
    select * into rec from public.records where secret_hash = p_secret_hash for update;
    if not found then
      return null;
    end if;
    if (select count(*) from public.papers where record_id = rec.id) >= 20 then
      raise exception 'This folder is full' using errcode = 'WV002';
    end if;
  end if;
  select seal into prev from public.papers where record_id = rec.id order by id desc limit 1;
  prev := coalesce(prev, rec.id::text);
  s := public.paper_seal(prev, p_kind, p_terms, p_source_hash, at);
  insert into public.papers (record_id, kind, terms, source_hash, created_at, prev_seal, seal)
    values (rec.id, p_kind, p_terms, p_source_hash, at, prev, s);
  return jsonb_build_object('kind', p_kind, 'savedAt', at, 'seal', s);
end $$;

-- Opens a folder and re-computes every seal, so a changed row shows up as broken.
create function public.open_record(p_hash text)
returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('canEdit', bool_or(q.owner), 'papers', coalesce(jsonb_agg(jsonb_build_object(
      'kind', q.kind, 'terms', q.terms, 'sourceHash', q.source_hash, 'savedAt', q.created_at, 'seal', q.seal,
      'intact', q.seal = public.paper_seal(q.prev_seal, q.kind, q.terms, q.source_hash, q.created_at)
                and q.prev_seal = coalesce(q.before, q.record_id::text)
    ) order by q.id), '[]'::jsonb))
  from (
    select p.*, r.secret_hash = p_hash as owner, lag(p.seal) over (order by p.id) as before
    from public.papers p join public.records r on r.id = p.record_id
    where p_hash in (r.secret_hash, r.view_hash)
  ) q
  having count(*) > 0
$$;

create function public.delete_record(p_secret_hash text)
returns boolean language plpgsql set search_path = '' as $$
begin
  delete from public.records where secret_hash = p_secret_hash;
  return found;
end $$;

-- True when this reading is allowed. Counts it only when it is.
create function public.take_reading(p_bucket text, p_each integer, p_all integer)
returns boolean language plpgsql set search_path = '' as $$
declare
  today date := (now() at time zone 'utc')::date;
  mine  integer;
  total integer;
begin
  delete from public.reading_counts where day < today - 1;
  insert into public.reading_counts as r (day, bucket, used) values (today, 'all', 1)
    on conflict (day, bucket) do update set used = r.used + 1 returning used into total;
  insert into public.reading_counts as r (day, bucket, used) values (today, p_bucket, 1)
    on conflict (day, bucket) do update set used = r.used + 1 returning used into mine;
  if total > p_all or mine > p_each then
    update public.reading_counts set used = used - 1 where day = today and bucket in ('all', p_bucket);
    return false;
  end if;
  return true;
end $$;

-- Only the app's own server, signed with its AWS role, may use any of this.
revoke all on function public.refuse_paper_update(), public.paper_seal(text, text, jsonb, text, timestamptz),
  public.save_paper(text, text, text, jsonb, text), public.open_record(text), public.delete_record(text),
  public.take_reading(text, integer, integer) from public;
grant execute on function public.paper_seal(text, text, jsonb, text, timestamptz), public.save_paper(text, text, text, jsonb, text),
  public.open_record(text), public.delete_record(text), public.take_reading(text, integer, integer) to service_role;
grant select, insert, delete on public.records, public.papers to service_role;
grant update on public.records to service_role; -- "for update" locks the folder while a paper is added
grant select, insert, update, delete on public.reading_counts to service_role;
