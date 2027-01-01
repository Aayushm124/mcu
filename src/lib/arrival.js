/*
  People who come from Instagram saw the planet there and look for it. So they land on it, not on the home page.
  Once in a visit: whoever walks on to the home page stays there, also after a reload.
*/
const SENT = 'mcu-reel-sent-to-planet';
const INSTAGRAM = /(^|\.)instagram\.com$/;

/** Inside the small browser of an app. Google refuses to sign people in there. */
export const insideApp = /Instagram|FBAN|FBAV|musical_ly|; wv\)/.test(navigator.userAgent);

const cameFrom = () => {
  try {
    return new URL(document.referrer).hostname;
  } catch {
    return '';
  }
};

/** Call this before the pages look at the address. */
export function sendToPlanet() {
  const extra = new URLSearchParams(location.search);
  const fromInstagram =
    INSTAGRAM.test(cameFrom()) ||
    /Instagram/.test(navigator.userAgent) ||
    /^(ig|instagram)/i.test(extra.get('utm_source') ?? '');
  // a place in the address was chosen on purpose, and a code means somebody is on the way back from signing in
  if (!fromInstagram || location.hash || extra.has('code') || extra.has('error')) return;
  try {
    if (sessionStorage.getItem(SENT)) return;
    sessionStorage.setItem(SENT, '1');
  } catch {
    // no storage: then it happens on every visit
  }
  history.replaceState(null, '', '#secret-wars');
}
