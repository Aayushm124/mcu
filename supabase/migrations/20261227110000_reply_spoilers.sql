-- A reply can give something away too. The checker notices it, and the site covers the reply until somebody asks for it.

alter table public.replies add column spoiler boolean not null default false;

drop function public.save_reply(uuid, bigint, bigint, text, text);
create function public.save_reply(person uuid, theory bigint, parent bigint, text text, state text, spoiler boolean)
returns bigint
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
  insert into public.replies (theory_id, parent_id, author, text, state, spoiler)
  values (theory, parent, person, save_reply.text, save_reply.state, save_reply.spoiler) returning id into made;
  return made;
end $$;
revoke execute on function public.save_reply(uuid, bigint, bigint, text, text, boolean) from public, anon, authenticated;
grant execute on function public.save_reply(uuid, bigint, bigint, text, text, boolean) to service_role;

-- One theory with everything under it. A reply that is not live but has answers comes without its text and writer.
create or replace function public.read_theory(theory bigint)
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
          'spoiler', r.spoiler,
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
