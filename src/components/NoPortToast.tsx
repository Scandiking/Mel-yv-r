import { useState } from 'react';
import { useT } from '../i18n/useT';
import styles from './NoPortToast.module.css';

/** Shown when the position is too far from every Norwegian tide station. */
export function NoPortToast({ onChangeLocation }: { onChangeLocation: () => void }) {
  const t = useT();
  const [dismissed, setDismissed] = useState(false);
  if (dismissed) return null;

  return (
    <div className={styles.toast} role="status">
      <p className={styles.message}>{t.noPortNearby}</p>
      <div className={styles.actions}>
        <button className="status-btn" onClick={onChangeLocation}>{t.changeLocation}</button>
        <button className="status-btn" onClick={() => setDismissed(true)}>{t.close}</button>
      </div>
    </div>
  );
}
