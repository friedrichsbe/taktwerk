import { useState } from 'react';
import { TaktScreen } from './takt/TaktScreen';
import { TunerScreen } from './tuner/TunerScreen';

const TABS = [
  { id: 'takt', label: 'Takt' },
  { id: 'tuner', label: 'Tuner' },
  { id: 'studio', label: 'Studio', soon: 'Hier spielst du bald mit dir selbst im Orchester.' },
  { id: 'heft', label: 'Heft', soon: 'Hier steht später, wann du was geübt hast.' },
];

export function App() {
  const [tab, setTab] = useState('takt');
  const current = TABS.find((t) => t.id === tab)!;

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
        {current.soon && (
          <div className="view soon">
            <h1>{current.label}</h1>
            <p>{current.soon}</p>
          </div>
        )}
      </main>
      <nav>
        {TABS.map((t) => (
          <button key={t.id} aria-current={t.id === tab ? 'page' : undefined} onClick={() => setTab(t.id)}>
            <span>{t.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
