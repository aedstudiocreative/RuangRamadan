import {useEffect, useState} from 'react';
import {Compass, Loader2, LocateFixed, X} from 'lucide-react';
import {LocationState} from '../types/ramadan';

interface QiblaDialogProps {
  open: boolean;
  onClose: () => void;
  location: LocationState;
}

const KAABA_LAT = 21.422487;
const KAABA_LON = 39.826206;

function toRad(deg: number) {
  return (deg * Math.PI) / 180;
}

function toDeg(rad: number) {
  return (rad * 180) / Math.PI;
}

function calculateQibla(lat: number, lon: number): {bearing: number; distanceKm: number} {
  const phi1 = toRad(lat);
  const phi2 = toRad(KAABA_LAT);
  const dLon = toRad(KAABA_LON - lon);

  const y = Math.sin(dLon);
  const x = Math.cos(phi1) * Math.tan(phi2) - Math.sin(phi1) * Math.cos(dLon);
  const bearing = (toDeg(Math.atan2(y, x)) + 360) % 360;

  // Haversine distance
  const R = 6371;
  const dPhi = phi2 - phi1;
  const a =
    Math.sin(dPhi / 2) ** 2 +
    Math.cos(phi1) * Math.cos(phi2) * Math.sin(dLon / 2) ** 2;
  const distanceKm = R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return {bearing, distanceKm};
}

export function QiblaDialog({open, onClose, location}: QiblaDialogProps) {
  const [coords, setCoords] = useState<{lat: number; lon: number} | null>(
    location.lat !== undefined && location.lon !== undefined
      ? {lat: location.lat, lon: location.lon}
      : null
  );
  const [heading, setHeading] = useState<number | null>(null);
  const [sensorStatus, setSensorStatus] = useState<string>(
    'Tekan tombol di bawah untuk mengaktifkan lokasi & sensor kompas.'
  );
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);

  useEffect(() => {
    if (!open) {
      setListening(false);
      return;
    }
    if (location.lat !== undefined && location.lon !== undefined && !coords) {
      setCoords({lat: location.lat, lon: location.lon});
    }
  }, [open, location, coords]);

  useEffect(() => {
    if (!open || !listening) return;

    const handleOrientation = (event: DeviceOrientationEvent) => {
      const webkitHeading = (event as unknown as {webkitCompassHeading?: number}).webkitCompassHeading;
      if (typeof webkitHeading === 'number' && !Number.isNaN(webkitHeading)) {
        setHeading(webkitHeading);
        setSensorStatus('Sensor kompas aktif. Putar perangkat hingga panah emas mengarah ke atas.');
      } else if (typeof event.alpha === 'number' && !Number.isNaN(event.alpha)) {
        const computed = (360 - event.alpha) % 360;
        setHeading(computed);
        setSensorStatus('Sensor arah aktif (estimasi utara magnetik).');
      }
    };

    window.addEventListener('deviceorientationabsolute', handleOrientation as EventListener, true);
    window.addEventListener('deviceorientation', handleOrientation, true);
    return () => {
      window.removeEventListener('deviceorientationabsolute', handleOrientation as EventListener, true);
      window.removeEventListener('deviceorientation', handleOrientation, true);
    };
  }, [open, listening]);

  const startQibla = async () => {
    setLoading(true);
    setSensorStatus('Meminta izin lokasi akurat...');
    try {
      if (navigator.geolocation) {
        const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject, {
            enableHighAccuracy: true,
            timeout: 12000,
          });
        });
        setCoords({lat: pos.coords.latitude, lon: pos.coords.longitude});
      }

      // iOS 13+ permission flow
      const devOrient = DeviceOrientationEvent as unknown as {
        requestPermission?: () => Promise<'granted' | 'denied'>;
      };
      if (typeof devOrient?.requestPermission === 'function') {
        const res = await devOrient.requestPermission();
        if (res === 'granted') {
          setListening(true);
          setSensorStatus('Menunggu bacaan sensor kompas perangkat...');
        } else {
          setSensorStatus('Izin sensor kompas ditolak. Anda tetap dapat membaca sudut bearing di bawah.');
        }
      } else if ('DeviceOrientationEvent' in window) {
        setListening(true);
        setSensorStatus(
          'Mencari sensor kompas. Jika perangkat desktop tidak memiliki magnetometer, gunakan angka bearing terhadap arah Utara.'
        );
      } else {
        setSensorStatus('Sensor kompas tidak tersedia pada perangkat ini. Gunakan angka bearing di bawah.');
      }
    } catch {
      setSensorStatus(
        'Izin lokasi tidak diberikan. Jika koordinat kota belum tersedia, aktifkan izin lokasi di browser.'
      );
    } finally {
      setLoading(false);
    }
  };

  if (!open) return null;

  const year = new Date().getFullYear();
  const result = coords ? calculateQibla(coords.lat, coords.lon) : null;
  const roseRotation = heading !== null ? -heading : 0;
  const pointerRotation = result ? result.bearing : 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-white/75 dark:bg-[#071718]/80"
      role="dialog"
      aria-modal="true"
      aria-labelledby="qibla-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md rounded-3xl border border-[var(--line-strong)] bg-[var(--panel-solid)] p-6 relative max-h-[92vh] overflow-y-auto shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup Kompas Kiblat"
          className="absolute top-4 right-4 p-2 rounded-xl border border-[var(--line)] text-[var(--muted)] hover:text-[var(--text)]"
        >
          <X className="w-4 h-4" />
        </button>

        <p className="text-[11px] font-medium text-[var(--mint)]">Arah Kiblat</p>
        <h2 id="qibla-modal-title" className="font-display text-[28px] leading-tight text-[var(--text)] mt-1">
          Kompas Kiblat
        </h2>
        <p className="mt-2 text-[13px] text-[var(--muted)] leading-relaxed">
          Sudut bearing great-circle dari lokasi Anda menuju Ka’bah di Makkah, dihitung dari utara sejati.
        </p>

        <div className="mt-5 text-center">
          <div className="font-mono-num text-[38px] font-semibold text-[var(--gold)] leading-none">
            {result ? `${result.bearing.toFixed(1)}°` : '—'}
          </div>
          <p className="mt-1.5 text-[12px] text-[var(--muted)]">
            {result
              ? `Dari arah Utara searah jarum jam · Jarak ${Math.round(result.distanceKm).toLocaleString('id-ID')} km`
              : 'Koordinat lokasi belum aktif'}
          </p>
        </div>

        {/* Interactive Compass Dial */}
        <div className="mt-6 mb-5 flex justify-center">
          <div className="relative w-52 h-52 rounded-full border-2 border-[var(--line-strong)] bg-[var(--bg-elevated)] shadow-inner flex items-center justify-center">
            <div
              className="absolute inset-2 rounded-full transition-transform duration-150 ease-out"
              style={{transform: `rotate(${roseRotation}deg)`}}
            >
              <span className="absolute top-2 left-1/2 -translate-x-1/2 text-[12px] font-bold text-[var(--mint)]">
                U
              </span>
              <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[11px] font-medium text-[var(--muted)]">
                T
              </span>
              <span className="absolute bottom-2 left-1/2 -translate-x-1/2 text-[11px] font-medium text-[var(--muted)]">
                S
              </span>
              <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[11px] font-medium text-[var(--muted)]">
                B
              </span>

              {/* Pointer toward Ka'bah */}
              {result && (
                <div
                  className="absolute inset-0 flex justify-center"
                  style={{transform: `rotate(${pointerRotation}deg)`}}
                >
                  <div className="flex flex-col items-center pt-7">
                    <div className="w-0 h-0 border-l-[8px] border-r-[8px] border-b-[18px] border-l-transparent border-r-transparent border-b-[var(--gold)]" />
                    <div className="w-1 h-16 bg-gradient-to-b from-[var(--gold)] to-transparent rounded-full" />
                  </div>
                </div>
              )}
            </div>

            <div className="w-3.5 h-3.5 rounded-full bg-[var(--mint)] border-2 border-[var(--bg)] z-10" />
          </div>
        </div>

        <div className="space-y-2 text-[12px] bg-[var(--bg-elevated)] border border-[var(--line)] rounded-2xl p-3.5 text-[var(--muted)]">
          <div className="flex items-center justify-between gap-2">
            <span>Lokasi</span>
            <span className="font-mono-num text-[var(--text)]">
              {coords ? `${coords.lat.toFixed(4)}°, ${coords.lon.toFixed(4)}°` : 'Belum aktif'}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span>Heading</span>
            <span className="font-mono-num text-[var(--text)]">
              {heading !== null ? `${Math.round(heading)}°` : 'Manual / Utara'}
            </span>
          </div>
          <p className="pt-2 border-t border-[var(--line)] leading-relaxed">{sensorStatus}</p>
        </div>

        <button
          type="button"
          onClick={startQibla}
          disabled={loading}
          className="mt-4 w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[var(--mint)] text-white dark:text-[#071718] font-semibold text-[14px] hover:opacity-90 disabled:opacity-60 transition-opacity"
        >
          {loading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : coords ? (
            <Compass className="w-4 h-4" />
          ) : (
            <LocateFixed className="w-4 h-4" />
          )}
          <span>{listening ? 'Perbarui lokasi & kompas' : 'Izinkan lokasi & mulai kompas'}</span>
        </button>

        <p className="mt-3 text-[11px] text-[var(--muted)]/85 text-center leading-relaxed">
          Koordinat diproses langsung di perangkat Anda dan tidak dikirim ke server aplikasi.
        </p>

        <p className="mt-4 pt-3 border-t border-[var(--line)] text-center text-[11px] text-[var(--muted)]">
          @ {year} | Aed Studio Creative
        </p>
      </div>
    </div>
  );
}
