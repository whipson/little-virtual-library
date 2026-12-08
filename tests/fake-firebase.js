/* Stands in for src/firebase.js in the test build (vite build --mode fake). The "cloud" is whatever
   the test answers for /__cloud, so two browser contexts can share one. */
const USER = 'fake-user';
let listener = null;
const current = () => localStorage.getItem(USER) ? {uid: localStorage.getItem(USER), email: 'reader@example.com'} : null;

export function watch(onUser) { listener = onUser; queueMicrotask(() => onUser(current())); }
export async function signIn() { localStorage.setItem(USER, 'u1'); listener(current()); return {user: current()}; }
export async function leave() { localStorage.removeItem(USER); listener(null); }

async function ask(uid, body) {
  const response = await fetch('/__cloud/' + uid, body ? {method: 'POST', body: JSON.stringify(body)} : {});
  const answer = await response.json();
  if (answer && answer.error) throw Object.assign(new Error(answer.error), {code: answer.error});
  return answer;
}
export async function read(uid) {
  const found = await ask(uid);
  return found && {rev: found.rev, data: found.data, saved: new Date(found.saved)};
}
export async function write(uid, seen, data) { return (await ask(uid, {seen, data})).rev; }
