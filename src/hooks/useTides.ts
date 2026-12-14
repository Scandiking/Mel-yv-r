import { useCachedForecast } from './useCachedForecast';
import { fetchTides } from '../services/tidalApi';

const TTL_MS = 60 * 60 * 1000;

export function useTides(lat: number | null, lon: number | null) {
  return useCachedForecast('tides_cache', fetchTides, TTL_MS, lat, lon);
}
