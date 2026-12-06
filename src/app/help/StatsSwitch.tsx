import { useTranslation } from 'react-i18next';
import { useState } from 'react';

import { type Analytics, analytics as defaultAnalytics } from '../analytics';

interface Props {
  /** Injectable for tests; the app's tracker otherwise. */
  readonly tracker?: Analytics;
}

/**
 * The opt-out for usage statistics (#205), in the guide's footer. Hidden in
 * a build with no tracker configured, where there is nothing to switch. A
 * browser Do-Not-Track or Global Privacy Control signal turns statistics off
 * and is not overridden here.
 */
export function StatsSwitch({ tracker = defaultAnalytics }: Props) {
  const { t } = useTranslation('help');
  const [optedOut, setOptedOut] = useState(tracker.isOptedOut);
  if (!tracker.available) return null;
  const blocked = tracker.blockedByBrowser;
  const on = !blocked && !optedOut;
  return (
    <footer className="help__footer">
      <label className="help__stats">
        <input
          type="checkbox"
          checked={on}
          disabled={blocked}
          onChange={(e) => {
            const next = !e.target.checked;
            tracker.setOptedOut(next);
            setOptedOut(next);
          }}
        />
        {t('stats')}
      </label>
      <span className="help__stats-note">{blocked ? t('statsBlocked') : t('statsNote')}</span>
    </footer>
  );
}
