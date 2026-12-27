-- Deleting your own account: the sign-in, the nickname and everything you wrote go together.
-- Somebody who was banned can leave too, but can't come back with the same address: only a fingerprint of it stays.

create table public.barred (
  mark text primary key,
  created_at timestamptz not null default now()
);
alter table public.barred enable row level security;
revoke all on public.barred from anon, authenticated;

create function public.mark_of(person uuid) returns text
language sql stable security definer set search_path = '' as $$
  select encode(sha256(convert_to(lower(email), 'UTF8')), 'hex') from auth.users where id = person
$$;

create function public.leave() returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
begin
  if me is null then raise exception 'signed_out'; end if;
  insert into public.barred (mark)
  select public.mark_of(me) from public.profiles p where p.id = me and p.banned and public.mark_of(me) is not null
  on conflict do nothing;
  delete from auth.users where id = me;
end $$;

create or replace function public.save_name(person uuid, name text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.barred b where b.mark = public.mark_of(person)) then raise exception 'banned'; end if;
  if lower(save_name.name) in ('admin', 'administrator', 'moderator', 'mod', 'mcu_reel', 'mcureel', 'themcureel') then
    raise exception 'name_taken';
  end if;
  insert into public.profiles (id, name) values (person, save_name.name);
exception
  when unique_violation then raise exception 'name_taken';
end $$;

revoke execute on function public.mark_of(uuid), public.leave() from public, anon, authenticated;
grant execute on function public.leave() to authenticated, service_role;
