import { useState } from 'react';
import { ViewActive } from './back';
import { HeftScreen } from './heft/HeftScreen';
import { Arrival, isNew } from './start/Arrival';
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
  const [arriving, setArriving] = useState<'first' | 'again' | null>(() => (isNew() ? 'first' : null));
  const open = (id: string) => {
    if (id === 'studio') setStudioSeen(true);
    setTab(id);
  };

  if (arriving) {
    return (
      <div className="app">
        <Arrival
          again={arriving === 'again'}
          onDone={() => {
            setStudioSeen(tab === 'studio');
            setArriving(null);
          }}
        />
      </div>
    );
  }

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
            <HeftScreen onArrive={() => setArriving('again')} />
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
