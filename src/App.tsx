import { useState } from 'react';
import { StudioScreen } from './studio/StudioScreen';
import { TaktScreen } from './takt/TaktScreen';
import { TunerScreen } from './tuner/TunerScreen';

const TABS = [
  { id: 'takt', label: 'Takt' },
  { id: 'tuner', label: 'Tuner' },
  { id: 'studio', label: 'Studio' },
  { id: 'heft', label: 'Heft', soon: 'Hier steht später, wann du was geübt hast.' },
];

export function App() {
  const [tab, setTab] = useState('takt');
  const [studioSeen, setStudioSeen] = useState(false);
  const current = TABS.find((t) => t.id === tab)!;
  const open = (id: string) => {
    if (id === 'studio') setStudioSeen(true);
    setTab(id);
  };

  return (
    <div className="app">
      <main>
        {/* Bleibt eingehängt, damit der Takt beim Wechseln weiterläuft. */}
        <div className="view" hidden={tab !== 'takt'}>
          <TaktScreen />
        </div>
        {tab === 'tuner' && (
          <div className="view">
            <TunerScreen />
          </div>
        )}
        {/* Bleibt nach dem ersten Besuch offen, damit man an derselben Stelle weitermacht. */}
        {studioSeen && (
          <div className="view" hidden={tab !== 'studio'}>
            <StudioScreen active={tab === 'studio'} />
          </div>
        )}
        {current.soon && (
          <div className="view soon">
            <h1>{current.label}</h1>
            <p>{current.soon}</p>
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
