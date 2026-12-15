import { useEffect, useRef, useState } from 'react';

const OPTIONS = { enableHighAccuracy: true, maximumAge: 2000, timeout: 15000 };
const MIN_INTERVAL_MS = 4000;
const supported = typeof navigator !== 'undefined' && 'geolocation' in navigator;
const WAITING = { status: 'waiting', accuracy: null, message: '' };
const IDLE = { status: 'idle', accuracy: null, message: '' };

// Watches the device GPS and hands over a usable position at most every few seconds.
// status: 'idle' | 'waiting' | 'active' | 'weak' | 'denied' | 'unsupported' | 'error'
export default function useLiveLocation({ enabled, maxAccuracy = Infinity, onPosition }) {
  const [result, setResult] = useState(WAITING);
  const handler = useRef(onPosition);
  const lastSent = useRef(0);

  useEffect(() => {
    handler.current = onPosition;
  });

  useEffect(() => {
    if (!enabled || !supported) return undefined;
    lastSent.current = 0;
    setResult(WAITING);

    const watchId = navigator.geolocation.watchPosition(
      (position) => {
        const { latitude, longitude, accuracy } = position.coords;
        const rounded = Math.round(accuracy);

        if (accuracy > maxAccuracy) {
          setResult({ status: 'weak', accuracy: rounded, message: '' });
          return;
        }
        setResult({ status: 'active', accuracy: rounded, message: '' });

        const now = Date.now();
        if (now - lastSent.current >= MIN_INTERVAL_MS) {
          lastSent.current = now;
          handler.current({ lat: latitude, lng: longitude, accuracy });
        }
      },
      (error) => {
        setResult({
          status: error.code === error.PERMISSION_DENIED ? 'denied' : 'error',
          accuracy: null,
          message: error.message,
        });
      },
      OPTIONS,
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, [enabled, maxAccuracy]);

  if (!enabled) return IDLE;
  if (!supported) return { status: 'unsupported', accuracy: null, message: 'This browser cannot share location.' };
  return result;
}