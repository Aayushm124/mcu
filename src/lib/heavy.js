/*
  The heavy files (the globe and the sounds) come from jsDelivr, a free host that serves files straight from public GitHub
  projects. That way a busy day does not use up what the site itself may send in a month. If jsDelivr is slow, blocked or
  down, the site's own copy is used instead, so nothing depends on it.
*/

/* global __COMMIT__ */ // from vite.config.js: the version on GitHub this build was made from. Empty on your own computer
const ELSEWHERE = __COMMIT__ && `https://cdn.jsdelivr.net/gh/Aayushm124/mcu@${__COMMIT__}/public/`;
const PATIENCE = 5000; // milliseconds until jsDelivr has to answer

/** Fetch a file from public/. read(response) turns it into what you need; if that fails, the other copy is tried. */
export async function heavy(path, read, init) {
  if (ELSEWHERE) {
    const stop = new AbortController();
    const timer = setTimeout(() => stop.abort(), PATIENCE);
    try {
      const res = await fetch(ELSEWHERE + path, { ...init, signal: stop.signal });
      clearTimeout(timer);
      if (res.ok) return await read(res);
    } catch {
      // then from here
    }
    clearTimeout(timer);
  }
  const res = await fetch(`./${path}`, init);
  if (!res.ok) throw new Error(`${path}: ${res.status}`);
  return read(res);
}
