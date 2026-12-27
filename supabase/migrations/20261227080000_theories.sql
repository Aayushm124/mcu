-- Fan theories: who writes, what they write, upvotes and reports.
-- Nobody reads or writes these tables directly. The site only calls the functions below, and they check the rules.
-- Posting and nicknames are only for the server (service_role), because every text goes past the checker first.

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 3 and 20 and name !~ '[[:space:][:cntrl:]<>@/\\"''&]'),
  points int not null default 0, -- upvotes received, all together
  called_it int not null default 0, -- theories that came true
  banned boolean not null default false,
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);
create unique index profiles_name on public.profiles (lower(name));

create table public.theories (
  id bigint generated always as identity primary key,
  about text not null check (char_length(about) between 1 and 120), -- the id of a title in src/data/titles.js
  author uuid not null references public.profiles (id) on delete cascade,
  text text not null check (char_length(text) between 10 and 280),
  spoiler boolean not null default false,
  state text not null default 'waiting' check (state in ('live', 'waiting', 'hidden')),
  reviewed boolean not null default false, -- a person looked at it: reports no longer hide it by themselves
  verdict text check (verdict in ('true', 'busted')),
  votes int not null default 0,
  reply_count int not null default 0,
  created_at timestamptz not null default now()
);
create index theories_top on public.theories (votes desc, id desc) where state = 'live';
create index theories_new on public.theories (id desc) where state = 'live';
create index theories_about on public.theories (about);
create index theories_author on public.theories (author);

create table public.replies (
  id bigint generated always as identity primary key,
  theory_id bigint not null references public.theories (id) on delete cascade,
  parent_id bigint references public.replies (id) on delete cascade,
  author uuid not null references public.profiles (id) on delete cascade,
  text text not null check (char_length(text) <= 280),
  state text not null default 'waiting' check (state in ('live', 'waiting', 'hidden')),
  reviewed boolean not null default false,
  gone boolean not null default false, -- deleted by its writer, but there are answers under it
  votes int not null default 0,
  created_at timestamptz not null default now()
);
create index replies_theory on public.replies (theory_id);
create index replies_parent on public.replies (parent_id);
create index replies_author on public.replies (author);

create table public.upvotes (
  id bigint generated always as identity primary key,
  person uuid not null references public.profiles (id) on delete cascade,
  theory_id bigint references public.theories (id) on delete cascade,
  reply_id bigint references public.replies (id) on delete cascade,
  created_at timestamptz not null default now(),
  check (num_nonnulls(theory_id, reply_id) = 1),
  unique (theory_id, person),
  unique (reply_id, person)
);
create index upvotes_person on public.upvotes (person, created_at);

create table public.reports (
  id bigint generated always as identity primary key,
  person uuid not null references public.profiles (id) on delete cascade,
  theory_id bigint references public.theories (id) on delete cascade,
  reply_id bigint references public.replies (id) on delete cascade,
  reason text not null check (reason in ('Rude', 'Spoiler', 'Spam')),
  created_at timestamptz not null default now(),
  check (num_nonnulls(theory_id, reply_id) = 1),
  unique (theory_id, person),
  unique (reply_id, person)
);
create index reports_person on public.reports (person, created_at);

-- every text sent to the checker, also the rejected ones, so nobody can flood it
create table public.attempts (
  id bigint generated always as identity primary key,
  person uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('name', 'theory', 'reply')),
  created_at timestamptz not null default now()
);
create index attempts_person on public.attempts (person, created_at);

alter table public.profiles enable row level security;
alter table public.theories enable row level security;
alter table public.replies enable row level security;
alter table public.upvotes enable row level security;
alter table public.reports enable row level security;
alter table public.attempts enable row level security;
revoke all on public.profiles, public.theories, public.replies, public.upvotes, public.reports, public.attempts
  from anon, authenticated;

-- ---------- counting ----------

create function public.count_upvote() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  way int := case tg_op when 'INSERT' then 1 else -1 end;
  v public.upvotes := case tg_op when 'INSERT' then new else old end;
  writer uuid;
begin
  if v.theory_id is not null then
    update public.theories set votes = votes + way where id = v.theory_id returning author into writer;
  else
    update public.replies set votes = votes + way where id = v.reply_id returning author into writer;
  end if;
  update public.profiles set points = greatest(0, points + way) where id = writer;
  return null;
end $$;
create trigger count_upvote after insert or delete on public.upvotes
  for each row execute function public.count_upvote();

create function public.count_replies() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  t bigint := case tg_op when 'DELETE' then old.theory_id else new.theory_id end;
begin
  update public.theories
  set reply_count = (select count(*) from public.replies r where r.theory_id = t and r.state = 'live' and not r.gone)
  where id = t;
  return null;
end $$;
create trigger count_replies after insert or delete or update of state, gone on public.replies
  for each row execute function public.count_replies();

-- ---------- reading, for everybody ----------

-- sort: 'top', 'new', 'talk' or 'stamped'. 40 at a time.
create function public.read_theories(title text default null, sort text default 'top', skip int default 0)
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(to_jsonb(x) - 'place' order by x.place), '[]'::jsonb)
  from (
    select
      t.id, t.about, t.text, t.spoiler, t.verdict, t.votes, t.state, t.created_at as at, t.reply_count,
      p.name as who, p.points, p.called_it,
      t.author = (select auth.uid()) is true as mine,
      exists (select 1 from public.upvotes u where u.theory_id = t.id and u.person = (select auth.uid())) as voted,
      row_number() over (
        order by
          case sort when 'top' then t.votes when 'talk' then t.reply_count end desc nulls last,
          t.id desc
      ) as place
    from public.theories t
    join public.profiles p on p.id = t.author
    where (t.state = 'live' or t.author = (select auth.uid()))
      and (title is null or t.about = title)
      and (sort <> 'stamped' or t.verdict is not null)
    order by place
    limit 40 offset greatest(skip, 0)
  ) x
$$;

-- One theory with everything under it. A reply that is not live but has answers comes without its text and writer.
create function public.read_theory(theory bigint)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'id', t.id, 'about', t.about, 'text', t.text, 'spoiler', t.spoiler, 'verdict', t.verdict, 'votes', t.votes,
    'state', t.state, 'at', t.created_at, 'who', p.name, 'points', p.points, 'called_it', p.called_it,
    'mine', t.author = (select auth.uid()) is true,
    'voted', exists (select 1 from public.upvotes u where u.theory_id = t.id and u.person = (select auth.uid())),
    'replies', coalesce((
      select jsonb_agg(
        case when r.gone or not (r.state = 'live' or r.author = (select auth.uid()) is true)
        then jsonb_build_object('id', r.id, 'to', r.parent_id, 'gone', true, 'at', r.created_at, 'votes', 0)
        else jsonb_build_object(
          'id', r.id, 'to', r.parent_id, 'text', r.text, 'votes', r.votes, 'state', r.state, 'at', r.created_at,
          'who', w.name, 'points', w.points, 'called_it', w.called_it,
          'writer', r.author = t.author,
          'mine', r.author = (select auth.uid()) is true,
          'voted', exists (select 1 from public.upvotes u where u.reply_id = r.id and u.person = (select auth.uid()))
        ) end
        order by r.id)
      from (
        select * from public.replies a
        where a.theory_id = t.id
        and (
          a.state = 'live' and not a.gone
          or a.author = (select auth.uid()) and not a.gone
          or exists (select 1 from public.replies b where b.parent_id = a.id)
        )
        order by a.id limit 500
      ) r
      join public.profiles w on w.id = r.author
    ), '[]'::jsonb)
  )
  from public.theories t
  join public.profiles p on p.id = t.author
  where t.id = theory and (t.state = 'live' or t.author = (select auth.uid()))
$$;

-- ---------- for people who are signed in ----------

create function public.who_am_i() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('name', p.name, 'points', p.points, 'called_it', p.called_it, 'banned', p.banned,
    'is_admin', p.is_admin)
  from public.profiles p where p.id = (select auth.uid())
$$;

-- Everybody who does something needs a nickname and must not be banned.
create function public.must_join() returns uuid
language plpgsql stable security definer set search_path = '' as $$
declare
  person public.profiles;
begin
  select * into person from public.profiles where id = (select auth.uid());
  if person.id is null then raise exception 'signed_out'; end if;
  if person.banned then raise exception 'banned'; end if;
  return person.id;
end $$;

-- kind: 'theory' or 'reply'. Gives back the new number of upvotes.
create function public.upvote(kind text, post bigint, up boolean) returns int
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.must_join();
  writer uuid;
  closed boolean;
  total int;
begin
  if kind = 'theory' then
    select author, verdict is not null into writer, closed from public.theories where id = post and state = 'live';
  elsif kind = 'reply' then
    select author, false into writer, closed from public.replies where id = post and state = 'live' and not gone;
  end if;
  if writer is null then raise exception 'not_there'; end if;
  if writer = me then raise exception 'own_post'; end if;
  if closed then raise exception 'closed'; end if;

  if up then
    if (select count(*) from public.upvotes where person = me and created_at > now() - interval '1 hour') >= 200 then
      raise exception 'too_fast';
    end if;
    insert into public.upvotes (person, theory_id, reply_id)
    values (me, case when kind = 'theory' then post end, case when kind = 'reply' then post end)
    on conflict do nothing;
  elsif kind = 'theory' then
    delete from public.upvotes where person = me and theory_id = post;
  else
    delete from public.upvotes where person = me and reply_id = post;
  end if;

  if kind = 'theory' then select votes into total from public.theories where id = post;
  else select votes into total from public.replies where id = post; end if;
  return total;
end $$;

-- Three different people hide a post, until somebody has looked at it.
create function public.report(kind text, post bigint, reason text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.must_join();
begin
  if (select count(*) from public.reports where person = me and created_at > now() - interval '1 day') >= 30 then
    raise exception 'too_fast';
  end if;
  if kind = 'theory' and exists (select 1 from public.theories where id = post and state = 'live' and author <> me) then
    insert into public.reports (person, theory_id, reason) values (me, post, report.reason) on conflict do nothing;
    update public.theories set state = 'hidden'
    where id = post and not reviewed and (select count(*) from public.reports r where r.theory_id = post) >= 3;
  elsif kind = 'reply' and exists (select 1 from public.replies where id = post and state = 'live' and author <> me) then
    insert into public.reports (person, reply_id, reason) values (me, post, report.reason) on conflict do nothing;
    update public.replies set state = 'hidden'
    where id = post and not reviewed and (select count(*) from public.reports r where r.reply_id = post) >= 3;
  else
    raise exception 'not_there';
  end if;
end $$;

-- Delete something of your own. A theory takes everything under it along, a reply with answers leaves an empty spot.
create function public.remove_post(kind text, post bigint) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
begin
  if me is null then raise exception 'signed_out'; end if;
  if kind = 'theory' then
    delete from public.theories where id = post and author = me;
  elsif exists (select 1 from public.replies where parent_id = post) then
    update public.replies set gone = true, text = '' where id = post and author = me;
  else
    delete from public.replies where id = post and author = me;
  end if;
  if not found then raise exception 'not_there'; end if;
end $$;

-- ---------- only for the server, after the checker ----------

-- Before a text goes to the checker: may this person post right now?
create function public.start_post(person uuid, kind text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  is_banned boolean;
begin
  perform pg_advisory_xact_lock(hashtextextended(person::text, 0)); -- two at the same moment count as two
  select banned into is_banned from public.profiles where id = person;
  if is_banned then raise exception 'banned'; end if;
  if is_banned is null and kind <> 'name' then raise exception 'signed_out'; end if;
  if (select count(*) from public.attempts a
      where a.person = start_post.person and a.created_at > now() - interval '1 minute') >= 5
    or (select count(*) from public.attempts a
      where a.person = start_post.person and a.kind = start_post.kind and a.created_at > now() - interval '1 day')
      >= (case kind when 'name' then 10 when 'theory' then 10 else 60 end)
  then raise exception 'too_fast'; end if;
  insert into public.attempts (person, kind) values (start_post.person, start_post.kind);
  delete from public.attempts a where a.person = start_post.person and a.created_at < now() - interval '2 days';
end $$;

create function public.save_name(person uuid, name text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if lower(save_name.name) in ('admin', 'administrator', 'moderator', 'mod', 'mcu_reel', 'mcureel', 'themcureel') then
    raise exception 'name_taken';
  end if;
  insert into public.profiles (id, name) values (person, save_name.name);
exception
  when unique_violation then raise exception 'name_taken';
end $$;

create function public.save_theory(person uuid, about text, text text, spoiler boolean, state text) returns bigint
language sql security definer set search_path = '' as $$
  insert into public.theories (author, about, text, spoiler, state)
  values (person, about, text, spoiler, state) returning id
$$;

create function public.save_reply(person uuid, theory bigint, parent bigint, text text, state text) returns bigint
language plpgsql security definer set search_path = '' as $$
declare
  made bigint;
begin
  if not exists (select 1 from public.theories t where t.id = theory and t.state = 'live') then
    raise exception 'not_there';
  end if;
  if parent is not null and not exists (
    select 1 from public.replies r where r.id = parent and r.theory_id = theory and r.state = 'live' and not r.gone
  ) then raise exception 'not_there'; end if;
  insert into public.replies (theory_id, parent_id, author, text, state)
  values (theory, parent, person, save_reply.text, save_reply.state) returning id into made;
  return made;
end $$;

-- ---------- who may call what ----------

revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function public.read_theories(text, text, int), public.read_theory(bigint)
  to anon, authenticated, service_role;
grant execute on function
  public.who_am_i(), public.upvote(text, bigint, boolean), public.report(text, bigint, text),
  public.remove_post(text, bigint)
  to authenticated, service_role;
grant execute on function
  public.start_post(uuid, text), public.save_name(uuid, text),
  public.save_theory(uuid, text, text, boolean, text), public.save_reply(uuid, bigint, bigint, text, text)
  to service_role;
