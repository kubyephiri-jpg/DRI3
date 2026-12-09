/**
 * Steadies GPS fixes. Phones that mix GPS with Wi-Fi / cell-tower guesses (many Samsung models with Google
 * services) report positions that jump by tens or hundreds of metres. This filter
 *  1. throws away a clearly worse or impossible fix that arrives after a good one,
 *  2. blends the rest by accuracy (a Kalman filter), so a 15 m GPS fix beats a 600 m network guess.
 * Same file is used in the client and driver apps.
 */
export interface RawFix { lat: number; lng: number; acc: number; t: number; }
export interface SteadyFix { lat: number; lng: number; acc: number; }

const MIN_ACC = 5;
const METRES_PER_DEG = 111320;
const PROCESS_NOISE_MPS = 3;      // how fast a person/vehicle can wander when we know nothing (m/s)
const MAX_SPEED_MPS = 45;         // ~160 km/h: faster than this between fixes is a glitch
const GOOD_ACC = 60;              // a fix at least this accurate counts as "good"
const GOOD_FIX_MEMORY_MS = 120000;

const dist = (aLat: number, aLng: number, bLat: number, bLng: number) => {
  const r = Math.PI / 180;
  const dLat = (bLat - aLat) * METRES_PER_DEG;
  const dLng = (bLng - aLng) * METRES_PER_DEG * Math.cos(((aLat + bLat) / 2) * r);
  return Math.hypot(dLat, dLng);
};

export class LocationFilter {
  private lat = 0;
  private lng = 0;
  private variance = -1;
  private ts = 0;
  private lastGoodAt = 0;
  private rejected = 0;

  reset() { this.variance = -1; this.rejected = 0; this.lastGoodAt = 0; }

  update(fix: RawFix): SteadyFix | null {
    const acc = Math.max(MIN_ACC, Number.isFinite(fix.acc) ? fix.acc : 1000);
    const t = fix.t || Date.now();

    if (this.variance < 0) {
      this.lat = fix.lat; this.lng = fix.lng; this.variance = acc * acc; this.ts = t;
      if (acc <= GOOD_ACC) this.lastGoodAt = t;
      return { lat: this.lat, lng: this.lng, acc };
    }

    const dt = Math.max(0, (t - this.ts) / 1000);
    const moved = dist(this.lat, this.lng, fix.lat, fix.lng);
    const haveRecentGood = t - this.lastGoodAt < GOOD_FIX_MEMORY_MS;

    // 1. outliers: a poor network guess right after good GPS, or a jump that would need an impossible speed
    const poorAfterGood = haveRecentGood && acc > 3 * Math.sqrt(this.variance) && acc > 100;
    const impossible = dt > 0 && moved > acc + Math.sqrt(this.variance) + 40 && moved / Math.max(dt, 1) > MAX_SPEED_MPS;
    if ((poorAfterGood || impossible) && this.rejected < 4) {
      this.rejected++;
      return null;
    }
    this.rejected = 0; // several in a row that agree with each other: believe them

    // 2. Kalman blend
    this.variance += dt * PROCESS_NOISE_MPS * PROCESS_NOISE_MPS;
    const k = this.variance / (this.variance + acc * acc);
    this.lat += k * (fix.lat - this.lat);
    this.lng += k * (fix.lng - this.lng);
    this.variance = (1 - k) * this.variance;
    this.ts = t;
    if (acc <= GOOD_ACC) this.lastGoodAt = t;
    return { lat: this.lat, lng: this.lng, acc: Math.sqrt(this.variance) };
  }
}
