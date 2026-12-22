// Die Zurück-Geste schließt, was zuoberst offen ist, statt die App zu verlassen.
// Jede offene Ebene hat einen Eintrag im Verlauf. So geht es im Browser und in der
// Android-App gleich (dort reicht MainActivity die Geste an den Verlauf weiter).

import { createContext, useContext, useEffect, useRef } from 'react';

interface Layer {
  level: number;
  close: () => void;
}

export class BackStack {
  private layers: Layer[] = [];
  private depth: number;
  /** Wir gehen gerade selbst zurück, weil eine Ebene über ihren Knopf zuging. */
  private leaving = false;

  constructor(private history: Pick<History, 'state' | 'pushState' | 'go'>) {
    this.depth = history.state?.layer ?? 0;
  }

  /** Höhere Stufen liegen weiter oben, egal in welcher Reihenfolge sie dazukommen. */
  add(layer: Layer): () => void {
    const at = this.layers.findIndex((l) => l.level > layer.level);
    this.layers.splice(at < 0 ? this.layers.length : at, 0, layer);
    return () => {
      this.layers = this.layers.filter((l) => l !== layer);
    };
  }

  /** Gleicht die Einträge im Verlauf an die offenen Ebenen an. */
  settle() {
    if (this.leaving) return;
    while (this.depth < this.layers.length) this.history.pushState({ layer: ++this.depth }, '');
    if (this.depth > this.layers.length) {
      this.leaving = true;
      this.history.go(this.layers.length - this.depth);
    }
  }

  /** Der Verlauf hat sich bewegt: durch die Geste oder durch `settle`. */
  moved(state: { layer?: number } | null) {
    const to = state?.layer ?? 0;
    if (this.leaving) this.leaving = false;
    else for (let i = this.depth; i > to; i--) this.layers.pop()?.close();
    this.depth = to;
    this.settle();
  }
}

/** Ob der Bereich, in dem etwas offen ist, gerade zu sehen ist. */
export const ViewActive = createContext(true);

let stack: BackStack | null = null;
function shared() {
  if (!stack) {
    const created = (stack = new BackStack(window.history));
    window.addEventListener('popstate', (event) => created.moved(event.state));
  }
  return stack;
}

/** Solange `open` gilt, ruft die Zurück-Geste `close`. Stufen: 0 Seite, 1 Schublade, 2 darüber. */
export function useBack(open: boolean, close: () => void, level = 1) {
  const visible = useContext(ViewActive);
  const latest = useRef(close);
  latest.current = close;
  useEffect(() => {
    if (!open || !visible) return;
    const layers = shared();
    const remove = layers.add({ level, close: () => latest.current() });
    // Erst nach dem Zeichnen, damit der Wechsel von einer Ebene zur nächsten nicht hin und her springt.
    setTimeout(() => layers.settle());
    return () => {
      remove();
      setTimeout(() => layers.settle());
    };
  }, [open, visible, level]);
}
