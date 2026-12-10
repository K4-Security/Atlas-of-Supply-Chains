// Retire legacy workers on browsers that previously used the mock frontend on this origin.
navigator.serviceWorker?.getRegistrations().then((registrations) => {
  for (const r of registrations) if (r.active?.scriptURL.endsWith('/mockServiceWorker.js')) void r.unregister();
});
