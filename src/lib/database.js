/*
  The Supabase project behind the theories (see supabase/migrations).
  This key is meant to be public: it only opens what the database allows to every visitor.
  The secret key never belongs in this repository.
*/
export const DATABASE = 'https://pgqwzqopxtasslqbojru.supabase.co';
export const PUBLIC_KEY = 'sb_publishable_3VrFrdxi_lRZsi-ow9qjhw_q6Tj5XPn';

/** Call one of the functions in the database. token: the session of somebody who is signed in. */
export async function call(name, values = {}, token) {
  const answer = await fetch(`${DATABASE}/rest/v1/rpc/${name}`, {
    method: 'POST',
    headers: {
      apikey: PUBLIC_KEY,
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: JSON.stringify(values),
  });
  const body = await answer.json().catch(() => null);
  if (!answer.ok) throw new Error(body?.message ?? `The database answered ${answer.status}`);
  return body;
}
