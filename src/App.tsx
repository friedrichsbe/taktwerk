import { useState } from 'react';
import { ViewActive } from './back';
import { HeftScreen } from './heft/HeftScreen';
import { StudioScreen } from './studio/StudioScreen';
import { TaktScreen } from './takt/TaktScreen';
import { TunerScreen } from './tuner/TunerScreen';

const TABS = [
  { id: 'takt', label: 'Takt' },
  { id: 'tuner', label: 'Tuner' },
  { id: 'studio', label: 'Studio' },
  { id: 'heft', label: 'Heft' },
];

export function App() {
  const [tab, setTab] = useState('takt');
  const [studioSeen, setStudioSeen] = useState(false);
  const open = (id: string) => {
    if (id === 'studio') setStudioSeen(true);
    setTab(id);
  };

  return (
    <div className="app">
      <main>
        {/* Bleibt eingehängt, damit der Takt beim Wechseln weiterläuft. */}
        <div className="view" hidden={tab !== 'takt'}>
          <ViewActive value={tab === 'takt'}>
            <TaktScreen />
          </ViewActive>
        </div>
        {tab === 'tuner' && (
          <div className="view">
            <TunerScreen />
          </div>
        )}
        {/* Bleibt nach dem ersten Besuch offen, damit man an derselben Stelle weitermacht. */}
        {studioSeen && (
          <div className="view" hidden={tab !== 'studio'}>
            <ViewActive value={tab === 'studio'}>
              <StudioScreen active={tab === 'studio'} />
            </ViewActive>
          </div>
        )}
        {tab === 'heft' && (
          <div className="view">
            <HeftScreen />
          </div>
        )}
      </main>
      <nav>
        {TABS.map((t) => (
          <button key={t.id} aria-current={t.id === tab ? 'page' : undefined} onClick={() => open(t.id)}>
            <span>{t.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
