import { useCachedForecast } from './useCachedForecast';
import { fetchForecast } from '../services/yrApi';

const TTL_MS = 30 * 60 * 1000;

export function useWeather(lat: number | null, lon: number | null) {
  return useCachedForecast('weather_cache', fetchForecast, TTL_MS, lat, lon);
}
