/* Ruang Ramadan — Service Worker handler for Adzan notification actions */
self.addEventListener('notificationclick', function (event) {
  var action = event.action || '';
  var data = (event.notification && event.notification.data) || {};
  event.notification.close();

  if (action === 'stop-adzan' || data.isAdzan) {
    event.waitUntil(
      self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (clients) {
        var stopped = false;
        for (var i = 0; i < clients.length; i++) {
          clients[i].postMessage({ type: action === 'stop-adzan' ? 'STOP_ADZAN' : 'ADZAN_CLICKED', action: action });
          stopped = true;
        }
        if (action !== 'stop-adzan' && clients.length > 0 && 'focus' in clients[0]) {
          return clients[0].focus();
        }
        if (!stopped && action !== 'stop-adzan' && self.clients.openWindow) {
          return self.clients.openWindow((self.registration && self.registration.scope) || './');
        }
      })
    );
  }
});

self.addEventListener('notificationclose', function (event) {
  var data = (event.notification && event.notification.data) || {};
  if (data.isAdzan) {
    event.waitUntil(
      self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (clients) {
        for (var i = 0; i < clients.length; i++) {
          clients[i].postMessage({ type: 'STOP_ADZAN' });
        }
      })
    );
  }
});
