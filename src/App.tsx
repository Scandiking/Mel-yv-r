import { useGeolocation } from './hooks/useGeolocation';
import { useWeather } from './hooks/useWeather';
import { useTides } from './hooks/useTides';
import { useLocationName } from './hooks/useLocationName';
import { LocationConsent } from './components/LocationConsent';
import { CompassSpinner } from './components/CompassSpinner';
import { BirthdayCard } from './components/BirthdayCard';
import { CurrentWeather } from './components/CurrentWeather';
import { HourlyForecast } from './components/HourlyForecast';
import { HourlyCharts } from './components/HourlyCharts';
import { DailyForecast } from './components/DailyForecast';
import { NoPortToast } from './components/NoPortToast';
import { findNearestHarbor } from './services/nearestHarbor';
import { useT } from './i18n/useT';
import './App.css';

export default function App() {
  const t = useT();
  const geo = useGeolocation();
  const weather = useWeather(geo.lat, geo.lon);
  const tides = useTides(geo.lat, geo.lon);
  const locationName = useLocationName(geo.lat, geo.lon);

  if (geo.needsConsent) {
    return <LocationConsent onAllow={geo.requestGeolocation} onManual={geo.setManualLocation} />;
  }

  if (geo.loading) {
    return (
      <div className="status">
        <CompassSpinner />
        <p>{t.findingPosition}</p>
      </div>
    );
  }

  if (geo.error) {
    return <LocationConsent error={geo.error} onAllow={geo.requestGeolocation} onManual={geo.setManualLocation} />;
  }

  if (weather.loading && !weather.data) {
    return (
      <div className="status">
        <CompassSpinner />
        <p>{t.loadingForecast}</p>
      </div>
    );
  }

  if (!weather.data) {
    return (
      <div className="status">
        <p className="error-msg">{t.weatherLoadError}<br />{weather.error}</p>
        <button className="status-btn" onClick={weather.retry}>{t.retry}</button>
        <button className="status-btn" onClick={geo.resetLocation}>{t.changeLocation}</button>
      </div>
    );
  }

  // Saved data may be hours old: start at the step that covers the current time
  const allSteps = weather.data.properties.timeseries;
  const now = Date.now();
  const firstIndex = allSteps.findLastIndex((step) => new Date(step.time).getTime() <= now);
  const timeseries = allSteps.slice(Math.max(firstIndex, 0));
  const current = timeseries[0];

  return (
    <main className="app">
      <header className="app-header">
        <button className="location" onClick={geo.resetLocation} title={t.changeLocation}>
          <span className="location-name">
            {locationName ?? `${geo.lat?.toFixed(3)}° N`}
          </span>
          {locationName && (
            <span className="coords">
              {geo.lat?.toFixed(3)}° N, {geo.lon?.toFixed(3)}{t.coordsSuffix}
            </span>
          )}
        </button>
      </header>

      <div className="sec-birthday">
        <BirthdayCard />
      </div>

      <div className="sec-current">
        {current && (
          <CurrentWeather current={current} stale={weather.stale} updatedAt={weather.updatedAt} />
        )}
      </div>

      <div className="divider" />

      <div className="sec-hourly">
        {timeseries.length > 0 && (
          <HourlyForecast timeseries={timeseries} />
        )}
      </div>

      <div className="divider" />

      <div className="sec-charts">
        {timeseries.length > 0 && (
          <HourlyCharts timeseries={timeseries} tides={tides.data} tidesFailed={!!tides.error && !tides.data} />
        )}
      </div>

      <div className="divider" />

      <div className="sec-daily">
        {timeseries.length > 0 && (
          <DailyForecast timeseries={timeseries} />
        )}
      </div>

      {geo.lat !== null && geo.lon !== null && findNearestHarbor(geo.lat, geo.lon) === null && (
        <NoPortToast key={`${geo.lat},${geo.lon}`} onChangeLocation={geo.resetLocation} />
      )}

      <footer className="app-footer">
        <p>
          {t.dataCredit} <a href="https://api.met.no/doc/License" target="_blank" rel="noopener">MET Norway</a>
          {' · '}
          {t.placeCredit} <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a>
        </p>
        <a href="/personvern.html">{t.privacy}</a>
      </footer>
    </main>
  );
}
