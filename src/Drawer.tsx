import type { ReactNode } from 'react';

/** Ein Blatt, das sich über den unteren Teil des Screens schiebt. */
export function Drawer({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className="drawer" role="dialog" aria-label={title}>
      <div className="drawer-head">
        <h2>{title}</h2>
        <button className="close" onClick={onClose}>
          Fertig
        </button>
      </div>
      {children}
    </div>
  );
}
