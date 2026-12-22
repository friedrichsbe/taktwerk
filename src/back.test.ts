import { describe, expect, test, vi } from 'vitest';
import { BackStack } from './back';

/** Ein Verlauf wie im Browser; `back` ist die Geste. */
function setup(start = 0) {
  const entries: ({ layer: number } | null)[] = [null, ...Array.from({ length: start }, (_, i) => ({ layer: i + 1 }))];
  let at = start;
  const pending: (() => void)[] = [];
  const history = {
    get state() {
      return entries[at];
    },
    pushState(state: { layer: number }) {
      entries.splice(++at, Infinity, state);
    },
    go(by = 0) {
      pending.push(() => {
        at += by;
        stack.moved(entries[at]);
      });
    },
  };
  const stack = new BackStack(history);
  const flush = () => pending.splice(0).forEach((f) => f());
  return { stack, flush, position: () => at, move: (by: number) => (history.go(by), flush()) };
}

describe('Zurück-Geste', () => {
  test('schließt erst die Schublade, dann das Stück', () => {
    const { stack, move, position } = setup();
    const closed: string[] = [];
    // Nach einem Bereichswechsel meldet sich die Schublade vor der Seite.
    stack.add({ level: 1, close: () => closed.push('Schublade') });
    stack.add({ level: 0, close: () => closed.push('Stück') });
    stack.settle();
    expect(position()).toBe(2);
    move(-1);
    expect(closed).toEqual(['Schublade']);
    move(-1);
    expect(closed).toEqual(['Schublade', 'Stück']);
    expect(position()).toBe(0);
  });

  test('räumt den Verlauf auf, wenn eine Ebene über ihren Knopf zugeht', () => {
    const { stack, flush, position } = setup();
    const close = vi.fn();
    const remove = stack.add({ level: 1, close });
    stack.settle();
    remove();
    stack.settle();
    // Noch bevor der Browser zurück ist, geht schon die nächste Schublade auf.
    stack.add({ level: 1, close });
    stack.settle();
    flush();
    expect(position()).toBe(1);
    expect(close).not.toHaveBeenCalled();
  });

  test('kommt nach Neuladen und Vorwärts wieder auf den richtigen Stand', () => {
    const reloaded = setup(2);
    reloaded.stack.settle();
    reloaded.flush();
    expect(reloaded.position()).toBe(0);

    const { stack, move, flush, position } = setup();
    const close = vi.fn();
    stack.add({ level: 1, close });
    stack.settle();
    move(-1);
    move(1);
    flush();
    expect(position()).toBe(0);
    expect(close).toHaveBeenCalledTimes(1);
  });
});
