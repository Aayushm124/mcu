import { call } from '../src/lib/database.js';

/*
  Supabase pauses a free project after a week with too few requests. Vercel calls this a few times a day (vercel.json),
  so the theories stay reachable in quiet weeks too.
*/
export async function GET(request) {
  if (!request.headers.get('user-agent')?.startsWith('vercel-cron/')) return new Response('Not found', { status: 404 });
  try {
    for (const sort of ['top', 'new', 'talk']) await call('read_theories', { sort });
    return new Response('Awake');
  } catch (err) {
    console.error('The database did not answer:', err);
    return new Response('No answer', { status: 502 });
  }
}
