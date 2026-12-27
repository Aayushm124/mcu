-- The control room: one private page for the person who runs the site.
-- Every function here first checks that the caller is an admin. is_admin can only be set in the dashboard, by hand.
-- A banned person can't write or vote, and everything they wrote is out of sight. A ban can be taken back.

alter table public.theories add column doubt text; -- why the checker let it wait: one of its words, or 'nobody'
alter table public.replies add column doubt text;
alter table public.reports add column settled boolean not null default false; -- an admin has decided about it
create index reports_open on public.reports (theory_id, reply_id) where not settled;

-- ---------- the server hands over the doubt ----------

drop function public.save_theory(uuid, text, text, boolean, text);
create function public.save_theory(
  person uuid, about text, text text, spoiler boolean, state text, doubt text default null
) returns bigint
language sql security definer set search_path = '' as $$
  insert into public.theories (author, about, text, spoiler, state, doubt)
  values (person, about, text, spoiler, state, doubt) returning id
$$;

drop function public.save_reply(uuid, bigint, bigint, text, text, boolean);
create function public.save_reply(
  person uuid, theory bigint, parent bigint, text text, state text, spoiler boolean, doubt text default null
) returns bigint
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
  insert into public.replies (theory_id, parent_id, author, text, state, spoiler, doubt)
  values (theory, parent, person, save_reply.text, save_reply.state, save_reply.spoiler, save_reply.doubt)
  returning id into made;
  return made;
end $$;

-- ---------- what a banned person wrote is out of sight ----------

create function public.replies_under(theory bigint) returns bigint
language sql stable security definer set search_path = '' as $$
  select count(*) from public.replies r join public.profiles p on p.id = r.author
  where r.theory_id = theory and r.state = 'live' and not r.gone and not p.banned
$$;

create or replace function public.count_replies() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  t bigint := case tg_op when 'DELETE' then old.theory_id else new.theory_id end;
begin
  update public.theories set reply_count = public.replies_under(t) where id = t;
  return null;
end $$;

create or replace function public.read_theories(title text default null, sort text default 'top', skip int default 0)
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
    where (t.state = 'live' and not p.banned or t.author = (select auth.uid()))
      and (title is null or t.about = title)
      and (sort <> 'stamped' or t.verdict is not null)
    order by place
    limit 40 offset greatest(skip, 0)
  ) x
$$;

create or replace function public.read_theory(theory bigint)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'id', t.id, 'about', t.about, 'text', t.text, 'spoiler', t.spoiler, 'verdict', t.verdict, 'votes', t.votes,
    'state', t.state, 'at', t.created_at, 'who', p.name, 'points', p.points, 'called_it', p.called_it,
    'mine', t.author = (select auth.uid()) is true,
    'voted', exists (select 1 from public.upvotes u where u.theory_id = t.id and u.person = (select auth.uid())),
    'replies', coalesce((
      select jsonb_agg(
        case when not r.seen
        then jsonb_build_object('id', r.id, 'to', r.parent_id, 'gone', true, 'at', r.created_at, 'votes', 0)
        else jsonb_build_object(
          'id', r.id, 'to', r.parent_id, 'text', r.text, 'votes', r.votes, 'state', r.state, 'at', r.created_at,
          'spoiler', r.spoiler,
          'who', r.name, 'points', r.points, 'called_it', r.called_it,
          'writer', r.author = t.author,
          'mine', r.author = (select auth.uid()) is true,
          'voted', exists (select 1 from public.upvotes u where u.reply_id = r.id and u.person = (select auth.uid()))
        ) end
        order by r.id)
      from (
        select * from (
          select a.*, w.name, w.points, w.called_it,
            not a.gone and (a.state = 'live' and not w.banned or a.author = (select auth.uid()) is true) as seen
          from public.replies a
          join public.profiles w on w.id = a.author
          where a.theory_id = t.id
        ) a
        where a.seen or exists (select 1 from public.replies b where b.parent_id = a.id)
        order by a.id limit 500
      ) r
    ), '[]'::jsonb)
  )
  from public.theories t
  join public.profiles p on p.id = t.author
  where t.id = theory and (t.state = 'live' and not p.banned or t.author = (select auth.uid()))
$$;

-- ---------- the control room ----------

create function public.must_run_it() returns uuid
language plpgsql stable security definer set search_path = '' as $$
declare
  me uuid;
begin
  select id into me from public.profiles where id = (select auth.uid()) and is_admin and not banned;
  if me is null then raise exception 'not_there'; end if;
  return me;
end $$;

-- Theories and replies in one list. todo: somebody has to decide about it.
create function public.every_post() returns table (
  kind text, id bigint, theory bigint, about text, text text, answers text, spoiler boolean, state text, doubt text,
  verdict text, votes int, reply_count int, at timestamptz, author uuid, reports jsonb, todo boolean
)
language sql stable security definer set search_path = '' as $$
  select a.*, r.list, not p.banned and (a.state <> 'live' or r.list is not null)
  from (
    select 'theory', t.id, t.id, t.about, t.text, null, t.spoiler, t.state, t.doubt,
      t.verdict, t.votes, t.reply_count, t.created_at, t.author
    from public.theories t
    union all
    select 'reply', r.id, r.theory_id, t.about, r.text, coalesce(up.text, t.text), r.spoiler, r.state, r.doubt,
      null, r.votes, 0, r.created_at, r.author
    from public.replies r
    join public.theories t on t.id = r.theory_id
    left join public.replies up on up.id = r.parent_id
    where not r.gone
  ) a (kind, id, theory, about, text, answers, spoiler, state, doubt, verdict, votes, reply_count, at, author)
  join public.profiles p on p.id = a.author
  left join lateral (
    select jsonb_object_agg(o.reason, o.n) as list from (
      select reason, count(*) as n from public.reports
      where not settled
        and case a.kind when 'theory' then theory_id = a.id else reply_id = a.id end
      group by reason
    ) o
  ) r on true
$$;

-- want: 'todo' (oldest first), 'stamps' (theories without a stamp, most upvotes first) or 'all' (newest first).
-- titles: only theories about these. find: a part of the nickname or the text. 40 at a time.
create function public.admin_posts(want text, titles text[] default null, find text default null, skip int default 0)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.must_run_it();
  return (
    select coalesce(jsonb_agg(to_jsonb(x) - 'place' - 'author' order by x.place), '[]'::jsonb)
    from (
      select e.*, p.name as who, p.points, p.called_it, p.banned, e.author = (select auth.uid()) as mine,
        row_number() over (order by
          case want when 'todo' then e.at end,
          case want when 'stamps' then e.votes end desc,
          e.at desc, e.kind, e.id desc
        ) as place
      from public.every_post() e
      join public.profiles p on p.id = e.author
      where case want
          when 'todo' then e.todo
          when 'stamps' then e.kind = 'theory' and e.state = 'live' and e.verdict is null and not p.banned
          when 'all' then true
          else false
        end
        and (titles is null or e.about = any (titles))
        and (coalesce(find, '') = '' or strpos(lower(p.name || ' ' || e.text), lower(find)) > 0)
      order by place
      limit 40 offset greatest(skip, 0)
    ) x
  );
end $$;

create function public.admin_numbers() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.must_run_it();
  return jsonb_build_object(
    'todo', (select count(*) from public.every_post() where todo),
    'people', (select count(*) from public.profiles),
    'theories', (select count(*) from public.theories where state = 'live'),
    'replies', (select count(*) from public.replies where state = 'live' and not gone),
    'upvotes', (select count(*) from public.upvotes)
  );
end $$;

-- what: 'show' puts it up the way it is, 'cover' and 'uncover' also change the spoiler cover,
-- 'delete' takes it away for good.
create function public.admin_decide(kind text, post bigint, what text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.must_run_it();
  if kind not in ('theory', 'reply') or what not in ('show', 'cover', 'uncover', 'delete') then
    raise exception 'not_there';
  end if;

  if what = 'delete' then
    if kind = 'theory' then
      delete from public.theories where id = post;
    elsif exists (select 1 from public.replies where parent_id = post) then
      update public.replies set gone = true, text = '' where id = post and not gone;
    else
      delete from public.replies where id = post;
    end if;
  elsif kind = 'theory' then
    update public.theories set state = 'live', reviewed = true, doubt = null,
      spoiler = what = 'cover' or spoiler and what <> 'uncover'
    where id = post;
  else
    update public.replies set state = 'live', reviewed = true, doubt = null,
      spoiler = what = 'cover' or spoiler and what <> 'uncover'
    where id = post and not gone;
  end if;
  if not found then raise exception 'not_there'; end if;

  update public.reports r set settled = true
  where case kind when 'theory' then r.theory_id = post else r.reply_id = post end;
end $$;

-- verdict: 'true', 'busted', or nothing to take the stamp off again.
create function public.admin_stamp(theory bigint, verdict text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  t public.theories;
begin
  perform public.must_run_it();
  select * into t from public.theories where id = theory and state = 'live' for update;
  if t.id is null then raise exception 'not_there'; end if;
  update public.theories set verdict = admin_stamp.verdict where id = t.id;
  update public.profiles
  set called_it = greatest(0, called_it
    + (admin_stamp.verdict is not distinct from 'true')::int - (t.verdict is not distinct from 'true')::int)
  where id = t.author;
end $$;

-- Banned people first, then the newest. find: a part of the nickname.
create function public.admin_people(find text default null, skip int default 0) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.must_run_it();
  return (
    select coalesce(jsonb_agg(to_jsonb(x) - 'place' order by x.place), '[]'::jsonb)
    from (
      select p.name as who, p.points, p.called_it, p.banned, p.created_at as at,
        p.id = (select auth.uid()) as mine,
        (select count(*) from public.theories t where t.author = p.id) as theories,
        (select count(*) from public.replies r where r.author = p.id and not r.gone) as replies,
        row_number() over (order by p.banned desc, p.created_at desc, p.name) as place
      from public.profiles p
      where coalesce(find, '') = '' or strpos(lower(p.name), lower(find)) > 0
      order by place
      limit 40 offset greatest(skip, 0)
    ) x
  );
end $$;

create function public.admin_ban(who text, banned boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare
  person uuid;
begin
  perform public.must_run_it();
  update public.profiles p set banned = admin_ban.banned
  where lower(p.name) = lower(who) and not p.is_admin returning p.id into person;
  if person is null then raise exception 'not_there'; end if;
  update public.theories t set reply_count = public.replies_under(t.id)
  where t.id in (select r.theory_id from public.replies r where r.author = person);
end $$;

-- The site shows the way to the control room, with a number when something waits.
create or replace function public.who_am_i() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('name', p.name, 'points', p.points, 'called_it', p.called_it, 'banned', p.banned,
    'is_admin', p.is_admin,
    'todo', case when p.is_admin then (select count(*) from public.every_post() where todo) end)
  from public.profiles p where p.id = (select auth.uid())
$$;

-- ---------- who may call what ----------

revoke execute on function
  public.save_theory(uuid, text, text, boolean, text, text),
  public.save_reply(uuid, bigint, bigint, text, text, boolean, text),
  public.replies_under(bigint), public.must_run_it(), public.every_post(),
  public.admin_posts(text, text[], text, int), public.admin_numbers(), public.admin_decide(text, bigint, text),
  public.admin_stamp(bigint, text), public.admin_people(text, int), public.admin_ban(text, boolean)
  from public, anon, authenticated;
grant execute on function
  public.save_theory(uuid, text, text, boolean, text, text),
  public.save_reply(uuid, bigint, bigint, text, text, boolean, text)
  to service_role;
grant execute on function
  public.admin_posts(text, text[], text, int), public.admin_numbers(), public.admin_decide(text, bigint, text),
  public.admin_stamp(bigint, text), public.admin_people(text, int), public.admin_ban(text, boolean)
  to authenticated;
