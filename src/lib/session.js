import { DATABASE, PUBLIC_KEY } from './database.js';

/*
  Signing in with Google. Google's own button hands us a signed note about who somebody is, and the database trades
  it for a session. The session lives on this device and is renewed about once an hour.
*/
const GOOGLE_ID = '529094712835-fthc6nnqhrpq2vo72bgn2jb4tj8csevk.apps.googleusercontent.com';
const KEY = 'mcu-reel-session';

let session = load();

function load() {
  try {
    return JSON.parse(localStorage.getItem(KEY));
  } catch {
    return null;
  }
}
function keep(answer) {
  session = answer && {
    access: answer.access_token,
    refresh: answer.refresh_token,
    until: Date.now() + answer.expires_in * 1000,
  };
  try {
    session ? localStorage.setItem(KEY, JSON.stringify(session)) : localStorage.removeItem(KEY);
  } catch {
    // private windows can refuse storage: then it lasts until the page is closed
  }
}
// signed in or out in another tab
addEventListener('storage', (e) => e.key === KEY && (session = load()));

const auth = (path, body, token) =>
  fetch(`${DATABASE}/auth/v1/${path}`, {
    method: 'POST',
    headers: {
      apikey: PUBLIC_KEY,
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: JSON.stringify(body),
  });

export const signedIn = () => !!session;

// one tab at a time: a renewal can only be used once
const alone = (work) => (navigator.locks ? navigator.locks.request(KEY, work) : work());

/** The proof for the database, renewed when it is about to run out. Nothing when nobody is signed in. */
export async function token() {
  if (!session || session.until - Date.now() > 60e3) return session?.access;
  return alone(async () => {
    const stored = load();
    if (stored) session = stored;
    if (!session || session.until - Date.now() > 60e3) return session?.access;
    const answer = await auth('token?grant_type=refresh_token', { refresh_token: session.refresh });
    if (answer.ok) keep(await answer.json());
    else if (answer.status < 500 && answer.status !== 429) keep(null);
    else throw new Error('no_answer');
    return session?.access;
  });
}

export function forget() {
  const old = session?.access;
  keep(null);
  if (old) auth('logout?scope=local', {}, old).catch(() => {});
}

let script;
const loadGoogle = () =>
  (script ??= new Promise((done, failed) => {
    const el = document.createElement('script');
    el.src = 'https://accounts.google.com/gsi/client';
    el.onload = done;
    el.onerror = () => {
      script = null;
      el.remove();
      failed(new Error('no_google'));
    };
    document.head.append(el);
  }));

const secretText = () =>
  [...crypto.getRandomValues(new Uint8Array(24))].map((b) => b.toString(16).padStart(2, '0')).join('');
const fingerprint = async (text) =>
  new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)));

/*
  The long way round, for browsers where the button opens nothing: leave for Google's own page and come back.
  We keep a secret here and only send its fingerprint along, so nobody else can use the code we come back with.
*/
const TRIP = 'mcu-reel-trip';

export async function goToGoogle() {
  const secret = secretText() + secretText();
  sessionStorage.setItem(TRIP, JSON.stringify({ secret, place: location.hash }));
  const challenge = btoa(String.fromCharCode(...(await fingerprint(secret))))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
  location.assign(
    `${DATABASE}/auth/v1/authorize?${new URLSearchParams({
      provider: 'google',
      redirect_to: `${location.origin}/`,
      code_challenge: challenge,
      code_challenge_method: 's256',
    })}`,
  );
}

let trip; // { code, secret } of somebody who just came back

/** Back from Google's page? Puts the address back to where they left, and answers true. */
export function cameBack() {
  const found = new URLSearchParams(location.search);
  if (!found.has('code') && !found.has('error')) return false;
  let left;
  try {
    left = JSON.parse(sessionStorage.getItem(TRIP));
    sessionStorage.removeItem(TRIP);
  } catch {
    // no storage, so they never left from here
  }
  if (!left) return false;
  trip = { code: found.get('code'), secret: left.secret };
  history.replaceState(null, '', location.pathname + left.place);
  return true;
}

/** Finishes the trip. Answers true when somebody just signed in this way, false when there was no trip. */
export async function finishTrip() {
  if (!trip) return false;
  const { code, secret } = trip;
  trip = null;
  const answer = code && (await auth('token?grant_type=pkce', { auth_code: code, code_verifier: secret }));
  if (!answer?.ok) throw new Error('no_trip');
  keep(await answer.json());
  return true;
}

/** Puts Google's button into place. done() once somebody is signed in, failed(error) when that did not work. */
export async function googleButton(place, { done, failed }) {
  await loadGoogle();
  // the database only accepts a note that was made for this very visit
  const secret = secretText();
  const nonce = [...(await fingerprint(secret))].map((b) => b.toString(16).padStart(2, '0')).join('');
  const { id } = window.google.accounts;
  id.initialize({
    client_id: GOOGLE_ID,
    nonce,
    use_fedcm_for_button: true, // Chrome shows its own account list, so a pop-up blocker can't stop it
    callback: async ({ credential }) => {
      try {
        const answer = await auth('token?grant_type=id_token', {
          provider: 'google',
          id_token: credential,
          nonce: secret,
        });
        if (!answer.ok) throw new Error((await answer.json().catch(() => null))?.msg ?? `Answer ${answer.status}`);
        keep(await answer.json());
        done();
      } catch (err) {
        failed(err);
      }
    },
  });
  id.renderButton(place, { theme: 'filled_black', size: 'large', text: 'continue_with', shape: 'rectangular' });
}
