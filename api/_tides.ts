// Server-side tide lookup, shared by the Vercel Function (api/tides.ts) and the
// Vite dev middleware, so both behave the same.
import { parseTidalText } from './_tidalParse.js';
import { HARBOR_NAMES } from '../src/services/nearestHarbor.js';

const USER_AGENT = 'MeloyvaerApp/1.0 (https://github.com/Scandiking/Mel-yv-r)';

export interface TideResult {
  status: number;
  body: unknown;
}

export async function getTides(harbor: string | null): Promise<TideResult> {
  // Only forward known harbors: requests to MET go out under this app's name
  const name = HARBOR_NAMES.find((h) => h.toLowerCase() === harbor?.toLowerCase());
  if (!name) return { status: 400, body: { error: 'Unknown harbor' } };

  const upstream = `https://api.met.no/weatherapi/tidalwater/1.1/?harbor=${encodeURIComponent(name.toLowerCase())}`;

  try {
    const res = await fetch(upstream, {
      headers: { 'User-Agent': USER_AGENT },
      signal: AbortSignal.timeout(10_000),
    });

    if (!res.ok) {
      console.error(`Tides ${name}: MET answered ${res.status}`);
      return { status: 502, body: { error: `Upstream ${res.status}` } };
    }

    const json = parseTidalText(await res.text(), name);

    // A 200 we can't read means MET changed the format. Don't cache it as success.
    if (json.tideLocations[0].tide.length === 0) {
      console.error(`Tides ${name}: no data rows in MET response`);
      return { status: 502, body: { error: 'Unreadable upstream response' } };
    }

    return { status: 200, body: json };
  } catch (err) {
    console.error(`Tides ${name}: request failed`, err);
    return { status: 502, body: { error: 'Upstream failed' } };
  }
}
