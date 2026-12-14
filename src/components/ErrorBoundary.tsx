import { Component, type ReactNode } from 'react';
import { useT } from '../i18n/useT';

// Cached API data could be what crashed the render, so drop it before reloading.
// The location choice is kept.
const CACHE_KEYS = ['weather_cache', 'tides_cache', 'location_name_cache'];

function clearCacheAndReload() {
  try {
    CACHE_KEYS.forEach((key) => localStorage.removeItem(key));
  } catch {
    // storage unavailable — reload anyway
  }
  window.location.reload();
}

function CrashScreen() {
  const t = useT();
  return (
    <div className="status">
      <p className="error-msg">{t.crashMessage}</p>
      <button className="status-btn" onClick={clearCacheAndReload}>{t.crashReload}</button>
    </div>
  );
}

export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? <CrashScreen /> : this.props.children;
  }
}
