import { useEffect, useRef } from 'react';
import { useAudioPlayer } from 'expo-audio';
import { installWebAudioUnlock, playAlertSound } from '@/utils/audioAlerts';

// Replace the files in assets/sounds with the real tones (same names, same place):
//   direct trips:   pickup.mp3, stop.mp3, destination.mp3
//   deliveries:     atstore.mp3, atstop.mp3, atdestination.mp3
const pickupSound = require('../assets/sounds/pickup.mp3');
const stopSound = require('../assets/sounds/stop.mp3');
const destinationSound = require('../assets/sounds/destination.mp3');
const atStoreSound = require('../assets/sounds/atstore.mp3');
const atStopSound = require('../assets/sounds/atstop.mp3');
const atDestinationSound = require('../assets/sounds/atdestination.mp3');

const RADIUS_M = 80;

function meters(aLat: number, aLng: number, bLat: number, bLng: number) {
  const R = 6371000, r = Math.PI / 180;
  const dLat = (bLat - aLat) * r, dLng = (bLng - aLng) * r;
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(aLat * r) * Math.cos(bLat * r) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}

interface Args {
  orderId: string | null | undefined;
  tripStatus: string | null;
  isDirect: boolean;
  isStore: boolean;
  markers: { id: string; type: string; lat: number; lng: number }[];
  position: { latitude: number; longitude: number } | null;
}

/** Plays a tone once per place when the driver comes within ~80 m of the pickup / store / each stop / the destination. */
export function useZoneTones({ orderId, tripStatus, isDirect, isStore, markers, position }: Args) {
  const players = {
    pickup: useAudioPlayer(pickupSound),
    stop: useAudioPlayer(stopSound),
    destination: useAudioPlayer(destinationSound),
    atstore: useAudioPlayer(atStoreSound),
    atstop: useAudioPlayer(atStopSound),
    atdestination: useAudioPlayer(atDestinationSound),
  };
  // on the web build (inside the Android app) a sound is blocked until it has been unlocked by a tap
  useEffect(() => {
    const offs = Object.values(players).map((p) => installWebAudioUnlock(p as any));
    return () => offs.forEach((off) => off());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const played = useRef<Set<string>>(new Set());
  const lastOrder = useRef<string | null>(null);

  useEffect(() => {
    if (!orderId || !position || !tripStatus) return;
    if (lastOrder.current !== orderId) { lastOrder.current = orderId; played.current = new Set(); }
    let wanted: { type: string; tone: keyof typeof players }[] = [];
    if (isDirect) {
      if (tripStatus === 'accepted') wanted = [{ type: 'pickup', tone: 'pickup' }];
      else if (tripStatus === 'started' || tripStatus === 'in_progress') wanted = [{ type: 'stop', tone: 'stop' }, { type: 'dropoff', tone: 'destination' }];
    } else if (isStore) {
      if (tripStatus === 'accepted' || tripStatus === 'at_store') wanted = [{ type: 'store', tone: 'atstore' }];
      else if (tripStatus === 'picked_up') wanted = [{ type: 'stop', tone: 'atstop' }, { type: 'dropoff', tone: 'atdestination' }];
    }
    for (const w of wanted) {
      for (const m of markers) {
        if (m.type !== w.type) continue;
        const key = `${orderId}:${m.id}`;
        if (played.current.has(key)) continue;
        if (meters(position.latitude, position.longitude, m.lat, m.lng) <= RADIUS_M) {
          played.current.add(key);
          void playAlertSound(players[w.tone] as any).catch(() => undefined);
        }
      }
    }
  }, [orderId, tripStatus, isDirect, isStore, markers, position]);
}
