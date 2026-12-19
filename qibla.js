(() => {
  'use strict';
  const KAABA = { lat: 21.4225, lon: 39.8262 };
  const MAX_BEARING_UNCERTAINTY_DEG = 1;
  const dialog = document.getElementById('qibla-dialog');
  if (!dialog) return;
  const $ = id => document.getElementById(id);
  const face = $('qibla-compass');
  const rose = $('qibla-rose');
  const pointer = $('qibla-pointer');
  const bearingEl = $('qibla-bearing');
  const bearingNote = $('qibla-bearing-note');
  const locationEl = $('qibla-location');
  const sensorEl = $('qibla-sensor');
  const statusEl = $('qibla-status');
  const startButton = $('qibla-start');
  let active = false;
  let nativeMode = false;
  let bearing = NaN;
  let bearingError = NaN;
  let heading = NaN;
  let headingReady = false;
  let headingAccuracyText = '';
  let orientationSeen = false;
  let orientationRelativeOnly = false;
  let webListenersAttached = false;
  let orientationTimer = 0;

  const normalize = value => {
    if (!Number.isFinite(value)) return NaN;
    return ((value % 360) + 360) % 360;
  };
  function bearingFrom(lat, lon) {
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) return NaN;
    const phi1 = lat * Math.PI / 180;
    const phi2 = KAABA.lat * Math.PI / 180;
    const deltaLambda = (KAABA.lon - lon) * Math.PI / 180;
    const y = Math.sin(deltaLambda) * Math.cos(phi2);
    const x = Math.cos(phi1) * Math.sin(phi2) - Math.sin(phi1) * Math.cos(phi2) * Math.cos(deltaLambda);
    if (Math.hypot(x, y) < 1e-12) return NaN;
    return normalize(Math.atan2(y, x) * 180 / Math.PI);
  }
  function bearingUncertainty(lat, lon, accuracyM) {
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || !Number.isFinite(accuracyM) || accuracyM < 0) return NaN;
    const rad = Math.PI / 180;
    const phi1 = lat * rad;
    const phi2 = KAABA.lat * rad;
    const dPhi = (KAABA.lat - lat) * rad;
    const dLambda = (KAABA.lon - lon) * rad;
    const a = Math.sin(dPhi / 2) ** 2 + Math.cos(phi1) * Math.cos(phi2) * Math.sin(dLambda / 2) ** 2;
    const distanceM = 6371008.8 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(Math.max(0, 1 - a)));
    if (distanceM < 1) return 180;
    return Math.asin(Math.min(1, accuracyM / distanceM)) * 180 / Math.PI;
  }
  function smooth(previous, next, factor = 0.22) {
    if (!Number.isFinite(next)) return NaN;
    if (!Number.isFinite(previous)) return normalize(next);
    const delta = ((normalize(next) - normalize(previous) + 540) % 360) - 180;
    return normalize(previous + delta * Math.max(0, Math.min(1, factor)));
  }
  function displayBearing() {
    bearingEl.textContent = Number.isFinite(bearing)
      ? `${new Intl.NumberFormat('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(bearing)}°`
      : '—';
    if (!Number.isFinite(bearing)) {
      bearingNote.textContent = 'Bearing dihitung setelah lokasi tersedia.';
    } else if (Number.isFinite(bearingError)) {
      bearingNote.textContent = `Arah awal dari utara sejati · ketidakpastian lokasi diperkirakan ±${new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 }).format(bearingError)}°.`;
    } else {
      bearingNote.textContent = 'Arah awal menuju Ka’bah; akurasi lokasi belum dilaporkan.';
    }
    updateNeedle();
  }
  function updateNeedle() {
    const usable = Number.isFinite(bearing) && Number.isFinite(heading) && headingReady
      && Number.isFinite(bearingError) && bearingError <= MAX_BEARING_UNCERTAINTY_DEG;
    face.dataset.headingReady = usable ? 'true' : 'false';
    face.setAttribute('aria-label', usable
      ? 'Panah kompas Kiblat aktif dan menunjuk ke bearing yang dihitung.'
      : 'Dial kompas Kiblat; panah disembunyikan sampai heading dan lokasi cukup akurat.');
    if (usable) {
      rose.style.transform = `rotate(${-heading}deg)`;
      pointer.style.transform = `rotate(${bearing}deg)`;
    } else {
      rose.style.transform = 'rotate(0deg)';
      pointer.style.transform = 'rotate(0deg)';
    }
  }
  function setStatus(text, tone = 'info') {
    statusEl.textContent = text;
    statusEl.dataset.tone = tone;
  }
  function setLocation(lat, lon, accuracyM, precision = 'approximate', ageSeconds = 0) {
    const nextBearing = bearingFrom(lat, lon);
    bearing = nextBearing;
    bearingError = Number.isFinite(accuracyM) && accuracyM > 0 ? bearingUncertainty(lat, lon, accuracyM) : NaN;
    if (Number.isFinite(accuracyM) && accuracyM > 0) {
      const age = Number.isFinite(ageSeconds) && ageSeconds > 0 ? ` · lokasi berumur ${Math.round(ageSeconds)} dtk` : '';
      const prefix = precision === 'approximate' || accuracyM > 100 ? 'Lokasi perkiraan' : 'Estimasi lokasi';
      locationEl.textContent = `${prefix} ±${Math.round(accuracyM)} m${age}; diproses di perangkat.`;
    } else {
      locationEl.textContent = 'Lokasi tersedia, tetapi ketelitian sistem tidak dilaporkan.';
    }
    if (Number.isFinite(bearingError) && bearingError > MAX_BEARING_UNCERTAINTY_DEG) {
      setStatus('Lokasi terlalu perkiraan untuk mengarahkan panah secara layak. Bearing angka tetap ditampilkan sebagai perkiraan.', 'warning');
    } else if (!Number.isFinite(bearing)) {
      setStatus('Bearing tidak dapat ditentukan dari titik lokasi ini.', 'warning');
    } else if (!Number.isFinite(bearingError)) {
      setStatus('Akurasi lokasi tidak dilaporkan; bearing hanya perkiraan dan panah disembunyikan.', 'warning');
    } else if (!headingReady) {
      setStatus('Lokasi siap. Menunggu kompas absolut dengan akurasi yang memadai; panah tetap disembunyikan.', 'info');
    }
    displayBearing();
  }
  function onOrientation(event) {
    if (!active || nativeMode || !event) return;
    orientationSeen = true;
    let next = NaN;
    if (Number.isFinite(event.webkitCompassHeading)) {
      next = normalize(event.webkitCompassHeading);
      const accuracy = Number(event.webkitCompassAccuracy);
      if (Number.isFinite(accuracy) && accuracy >= 0) {
        headingReady = accuracy <= 15;
        headingAccuracyText = headingReady
          ? `Kompas browser tersedia · simpangan sensor sekitar ±${Math.round(accuracy)}°.`
          : `Simpangan kompas browser ±${Math.round(accuracy)}°; panah disembunyikan sampai stabil.`;
      } else {
        headingReady = false;
        headingAccuracyText = 'Arah kompas absolut tersedia, tetapi browser tidak melaporkan akurasinya; panah disembunyikan.';
      }
    } else if (event.absolute === true && Number.isFinite(event.alpha)) {
      // The user is instructed to hold the phone flat, screen up. W3C defines the flat heading as 360-alpha.
      const screenAngle = Number.isFinite(window.screen?.orientation?.angle)
        ? window.screen.orientation.angle
        : (Number.isFinite(window.orientation) ? window.orientation : 0);
      next = normalize(360 - event.alpha + screenAngle);
      headingReady = false;
      headingAccuracyText = 'Arah absolut tersedia, tetapi browser tidak melaporkan akurasinya; panah disembunyikan.';
    } else {
      orientationRelativeOnly = true;
      headingReady = false;
      heading = NaN;
      sensorEl.textContent = 'Browser hanya memberi orientasi relatif, bukan acuan utara; panah tidak ditampilkan.';
      updateNeedle();
      return;
    }
    if (Number.isFinite(next)) heading = smooth(heading, next);
    sensorEl.textContent = headingAccuracyText;
    updateNeedle();
    if (Number.isFinite(bearing) && headingReady && bearingError <= MAX_BEARING_UNCERTAINTY_DEG) {
      setStatus('Kompas aktif. Pegang ponsel mendatar dan jauhkan dari magnet atau logam besar.', 'good');
    }
  }
  function onGeolocationError(error) {
    if (!active || nativeMode) return;
    if (error && error.code === 1) {
      locationEl.textContent = 'Izin lokasi tidak diberikan.';
      setStatus('Tanpa izin lokasi, bearing tidak dihitung. Ketuk tombol untuk mencoba lagi; aplikasi tidak membuka Settings otomatis.', 'warning');
    } else if (error && error.code === 3) {
      locationEl.textContent = 'Lokasi belum merespons.';
      setStatus('Pencarian lokasi melewati batas waktu. Coba lagi di tempat terbuka.', 'warning');
    } else {
      locationEl.textContent = 'Lokasi perangkat belum tersedia.';
      setStatus('Tidak ada lokasi terbaru. Bearing tidak memakai kota atau koordinat bawaan.', 'warning');
    }
  }
  function startWebLocation() {
    if (!navigator.geolocation) {
      locationEl.textContent = 'Geolokasi tidak tersedia di browser ini.';
      setStatus('Browser tidak menyediakan akses lokasi; bearing tidak dihitung.', 'warning');
      return;
    }
    navigator.geolocation.getCurrentPosition(position => {
      if (!active || nativeMode) return;
      const c = position.coords;
      // Coordinates are used only for this in-memory calculation and are never stored or sent by this module.
      setLocation(c.latitude, c.longitude, c.accuracy, c.accuracy > 100 ? 'approximate' : 'reported', 0);
    }, onGeolocationError, { enableHighAccuracy: true, maximumAge: 0, timeout: 15000 });
  }
  async function startWebSensors() {
    const Orientation = window.DeviceOrientationEvent;
    if (!Orientation) {
      sensorEl.textContent = 'Browser tidak menyediakan sensor orientasi perangkat.';
      return;
    }
    try {
      if (typeof Orientation.requestPermission === 'function') {
        const permission = await Orientation.requestPermission();
        if (permission !== 'granted') {
          sensorEl.textContent = 'Izin sensor orientasi ditolak; panah tidak ditampilkan.';
          return;
        }
      }
      window.addEventListener('deviceorientation', onOrientation, true);
      window.addEventListener('deviceorientationabsolute', onOrientation, true);
      webListenersAttached = true;
      orientationTimer = window.setTimeout(() => {
        if (!active || nativeMode || orientationSeen) return;
        sensorEl.textContent = 'Kompas absolut tidak terdeteksi; bearing angka tetap dapat dipakai, panah disembunyikan.';
      }, 7000);
    } catch (_) {
      sensorEl.textContent = 'Izin sensor orientasi tidak tersedia; panah tidak ditampilkan.';
    }
  }
  function resetView() {
    bearing = NaN;
    bearingError = NaN;
    heading = NaN;
    headingReady = false;
    orientationSeen = false;
    orientationRelativeOnly = false;
    headingAccuracyText = '';
    face.dataset.headingReady = 'false';
    rose.style.transform = 'rotate(0deg)';
    pointer.style.transform = 'rotate(0deg)';
    bearingEl.textContent = '—';
    bearingNote.textContent = 'Bearing dihitung setelah lokasi tersedia.';
    locationEl.textContent = 'Belum meminta lokasi.';
    sensorEl.textContent = 'Kompas baru aktif setelah izin sensor tersedia.';
    setStatus('Lokasi dan sensor hanya diminta saat fitur ini dibuka.', 'info');
  }
  function sendNative(type) {
    try {
      if (typeof window.nativeRamadan?.postMessage !== 'function') return false;
      window.nativeRamadan.postMessage(JSON.stringify({ v: 1, type, path: '/app/ramadan/' }));
      return true;
    } catch (_) { return false; }
  }
  function onNativeUpdate(state) {
    if (!active || !nativeMode || !state || state.type !== 'QIBLA_STATE') return;
    if (typeof state.bearing === 'number' && Number.isFinite(state.bearing)) bearing = normalize(state.bearing);
    if (typeof state.bearingUncertaintyDeg === 'number' && Number.isFinite(state.bearingUncertaintyDeg)) bearingError = Math.max(0, state.bearingUncertaintyDeg);
    else bearingError = NaN;
    if (typeof state.heading === 'number' && Number.isFinite(state.heading)) heading = normalize(state.heading);
    else heading = NaN;
    headingReady = state.headingReady === true;
    const accuracy = Number(state.locationAccuracyM);
    if (Number.isFinite(accuracy) && accuracy > 0) {
      const age = Number(state.locationAgeSeconds);
      const ageText = Number.isFinite(age) && age > 0 ? ` · lokasi berumur ${Math.round(age)} dtk` : '';
      locationEl.textContent = `Lokasi perkiraan ±${Math.round(accuracy)} m${ageText}; diproses di perangkat.`;
    } else if (Number.isFinite(bearing)) {
      locationEl.textContent = 'Lokasi perkiraan tersedia; ketelitian sistem tidak dilaporkan.';
    } else {
      locationEl.textContent = state.status === 'location_denied' ? 'Izin lokasi tidak diberikan.' : 'Sedang mencari lokasi perangkat…';
    }
    const labels = { high: 'tinggi', medium: 'sedang', low: 'rendah', unreliable: 'belum andal', unknown: 'tidak dilaporkan', unavailable: 'tidak tersedia' };
    const sensorLabel = labels[state.sensorAccuracy] || 'tidak dilaporkan';
    sensorEl.textContent = state.sensorAvailable
      ? `Sensor kompas tersedia · akurasi ${sensorLabel}.`
      : 'Sensor kompas magnetik tidak terdeteksi pada perangkat ini; panah disembunyikan.';
    if (state.status === 'calibrating') sensorEl.textContent += ' Pegang mendatar dan gerakkan angka 8.';
    if (state.status === 'ready') sensorEl.textContent += ' Pegang ponsel mendatar; jauhkan dari magnet/logam.';
    setStatus(typeof state.message === 'string' ? state.message : 'Status kompas diperbarui.',
      state.status === 'ready' ? 'good' : ((state.status === 'location_denied' || state.status === 'location_unavailable' || state.status === 'location_uncertain' || state.status === 'calibrating') ? 'warning' : 'info'));
    displayBearing();
  }
  function stop() {
    active = false;
    window.clearTimeout(orientationTimer);
    orientationTimer = 0;
    if (webListenersAttached) {
      window.removeEventListener('deviceorientation', onOrientation, true);
      window.removeEventListener('deviceorientationabsolute', onOrientation, true);
      webListenersAttached = false;
    }
    if (nativeMode) sendNative('QIBLA_STOP');
    nativeMode = false;
    headingReady = false;
    heading = NaN;
    updateNeedle();
  }
  async function start() {
    if (active) stop();
    active = true;
    nativeMode = false;
    resetView();
    startButton.disabled = false;
    startButton.textContent = 'Perbarui lokasi & arah';
    if (typeof window.nativeRamadan?.postMessage === 'function') {
      nativeMode = true;
      locationEl.textContent = 'Lokasi dipakai di perangkat ini saja.';
      sensorEl.textContent = 'Memeriksa sensor kompas Android…';
      setStatus('Mengaktifkan lokasi saat fitur digunakan…', 'info');
      if (!sendNative('QIBLA_START')) {
        nativeMode = false;
        setStatus('Bridge Android tidak merespons. Tutup lalu buka fitur ini lagi.', 'warning');
      }
      return;
    }
    startWebLocation();
    await startWebSensors();
  }
  function open() {
    resetView();
    if (!dialog.open) dialog.showModal();
  }
  dialog.querySelector('[data-qibla-close]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', stop);
  dialog.addEventListener('click', event => {
    if (event.target === dialog) {
      const r = dialog.getBoundingClientRect();
      if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dialog.close();
    }
  });
  startButton.addEventListener('click', start);
  window.addEventListener('pagehide', stop);
  window.RamadanQibla = {
    open,
    leave() { stop(); if (dialog.open) dialog.close(); },
    onNativeUpdate,
    bearingFrom,
    bearingUncertainty,
    normalize,
    smooth,
    isNeedleVisible: () => face.dataset.headingReady === 'true'
  };
})();
