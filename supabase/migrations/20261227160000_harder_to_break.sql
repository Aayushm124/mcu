-- What the try-to-break-it round found.

-- 1. Replies that arrive in the same moment were counted wrong: wait for the theory first, then count.
create or replace function public.count_replies() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  t bigint := case tg_op when 'DELETE' then old.theory_id else new.theory_id end;
begin
  perform 1 from public.theories where id = t for no key update;
  update public.theories set reply_count = public.replies_under(t) where id = t;
  return null;
end $$;

-- 2. Nobody can take a nickname that looks like somebody else's: Bar0n_Mödock is BaronModock.
create function public.look_of(name text) returns text
language sql immutable set search_path = '' as $$
  select translate(lower(regexp_replace(normalize(name, nfkd), '[._\u0300-\u036f-]', '', 'g')), '013457lı', 'oieastii')
$$;
create unique index profiles_look on public.profiles (public.look_of(name));

-- 3. Deleting the account and coming straight back would reset the speed limits: that takes a day now.
alter table public.barred add column until timestamptz; -- nothing: for good

create function public.may_join(person uuid) returns void
language plpgsql stable security definer set search_path = '' as $$
declare
  b public.barred;
begin
  select * into b from public.barred where mark = public.mark_of(person) and (until is null or until > now());
  if b.mark is null then return; end if;
  if b.until is null then raise exception 'banned'; end if;
  raise exception 'come_back';
end $$;

create or replace function public.leave() returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
begin
  if me is null then raise exception 'signed_out'; end if;
  delete from public.barred where until < now();
  insert into public.barred (mark, until)
  select public.mark_of(me), case when p.banned then null else now() + interval '1 day' end
  from auth.users u left join public.profiles p on p.id = u.id
  where u.id = me and public.mark_of(me) is not null
  on conflict (mark) do nothing;
  delete from auth.users where id = me;
end $$;

create or replace function public.start_post(person uuid, kind text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  is_banned boolean;
begin
  perform pg_advisory_xact_lock(hashtextextended(person::text, 0)); -- two at the same moment count as two
  select banned into is_banned from public.profiles where id = person;
  if is_banned then raise exception 'banned'; end if;
  if kind = 'name' then perform public.may_join(person); end if;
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

create or replace function public.save_name(person uuid, name text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.may_join(person);
  if lower(save_name.name) in ('admin', 'administrator', 'moderator', 'mod', 'mcu_reel', 'mcureel', 'themcureel') then
    raise exception 'name_taken';
  end if;
  -- not Real_BaronModock either, when BaronModock runs the site
  if exists (
    select 1 from public.profiles p
    where p.is_admin and strpos(public.look_of(save_name.name), public.look_of(p.name)) > 0
  ) then raise exception 'name_taken'; end if;
  insert into public.profiles (id, name) values (person, save_name.name);
exception
  when unique_violation then raise exception 'name_taken';
end $$;

-- 4. The same text twice in a day is a double press or spam. Short replies like "so true" may come back.
create or replace function public.save_theory(
  person uuid, about text, text text, spoiler boolean, state text, doubt text default null
) returns bigint
language plpgsql security definer set search_path = '' as $$
declare
  made bigint;
begin
  perform pg_advisory_xact_lock(hashtextextended(person::text, 0));
  if exists (
    select 1 from public.theories t
    where t.author = person and lower(t.text) = lower(save_theory.text) and t.created_at > now() - interval '1 day'
  ) then raise exception 'twice'; end if;
  insert into public.theories (author, about, text, spoiler, state, doubt)
  values (person, save_theory.about, save_theory.text, save_theory.spoiler, save_theory.state, save_theory.doubt)
  returning id into made;
  return made;
end $$;

create or replace function public.save_reply(
  person uuid, theory bigint, parent bigint, text text, state text, spoiler boolean, doubt text default null
) returns bigint
language plpgsql security definer set search_path = '' as $$
declare
  made bigint;
begin
  perform pg_advisory_xact_lock(hashtextextended(person::text, 0));
  if exists (
    select 1 from public.replies r
    where r.author = person and lower(r.text) = lower(save_reply.text) and r.created_at > now() - interval '1 day'
      and (char_length(r.text) >= 20 or r.theory_id = theory and r.created_at > now() - interval '1 minute')
  ) then raise exception 'twice'; end if;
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

revoke execute on function public.look_of(text), public.may_join(uuid) from public, anon, authenticated;
