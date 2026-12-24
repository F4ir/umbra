// Only in incognito mode: did this site already have something here? It looks before the page itself runs, and only says yes or no.
import { tell } from './tell.js';
(async () => {
  let empty = false;
  try {
    // All questions go out at once, before the page can write anything. Firefox counts what the page writes meanwhile in estimate(), so there it asks each place by itself.
    const none = !localStorage.length, dbs = indexedDB.databases?.(), more = FIREFOX ? [self.caches?.keys().catch(() => []), navigator.serviceWorker?.getRegistrations().catch(() => [])] : [navigator.storage?.estimate?.().then(x => x.usage ? [x] : [])];
    empty = none && ![await dbs, ...await Promise.all(more)].some(x => x?.length);
  } catch { empty = false; }
  tell({ what: 'first', empty });
})();
