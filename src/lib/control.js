import { ask, dated, forgetMe } from './theories.js';

/*
  What the control room asks the database. Hiding the page is not what protects it: the database checks for every
  one of these that the caller is an admin (supabase/migrations/20261227140000_control_room.sql).
*/

/** want: 'todo', 'stamps' or 'all'. titles: only theories about these. find: a part of the nickname or the text. */
export const somePosts = async ({ want, titles = null, find = '', skip = 0 }) =>
  (await ask('admin_posts', { want, titles, find, skip })).map(dated);
export const somePeople = async ({ find = '', skip = 0 }) => (await ask('admin_people', { find, skip })).map(dated);
/** { todo, people, theories, replies, upvotes } */
export const numbers = () => ask('admin_numbers');

const change = async (name, values) => {
  await ask(name, values);
  forgetMe(); // the number of posts that wait is part of who we are
};
/** what: 'show', 'cover', 'uncover' or 'delete'. */
export const decide = (kind, id, what) => change('admin_decide', { kind, post: id, what });
/** verdict: 'true', 'busted', or null to take the stamp off. */
export const putStamp = (id, verdict) => change('admin_stamp', { theory: id, verdict });
export const ban = (who, banned) => change('admin_ban', { who, banned });
