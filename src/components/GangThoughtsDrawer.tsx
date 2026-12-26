import { useEffect } from 'react';
import { X } from 'lucide-react';
import { MemberThoughtsProfile } from '../utils/relations';
import { GangThoughtsBoard } from './GangThoughtsBoard';

interface GangThoughtsDrawerProps {
  open: boolean;
  onClose: () => void;
  profiles: MemberThoughtsProfile[];
}

export function GangThoughtsDrawer({ open, onClose, profiles }: GangThoughtsDrawerProps) {
  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Çete içi herkesin düşünceleri"
        className="w-full max-w-2xl h-full bg-[var(--t-bg)] border-l border-[var(--t-border-strong)] flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-[var(--t-border)] bg-[var(--t-bg-alt)]">
          <div>
            <p className="font-mono text-[11px] text-[var(--t-highlight)] tracking-[0.06em]">
              1882 Kamp Nabzı · Tüm Üyeler
            </p>
            <h2 className="mt-1 font-display text-xl font-semibold text-[var(--t-text)]">
              Herkesin Birbirine ve Sana Karşı Düşüncesi
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Düşünceler panelini kapat"
            className="p-2 text-[var(--t-muted)] hover:text-[var(--t-text)] cursor-pointer transition-colors shrink-0"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          <GangThoughtsBoard profiles={profiles} compact />
        </div>
      </aside>
    </div>
  );
}
