// Only in incognito mode: did this site already have something here? It looks before the page itself runs, and only says yes or no.
import { tell } from './tell.js';
(async () => {
  let empty = false;
  try { const none = !localStorage.length, all = navigator.storage?.estimate?.(), dbs = indexedDB.databases?.(); empty = none && !(await all)?.usage && !(await dbs)?.length; } catch { empty = false; }
  tell({ what: 'first', empty });
})();
