import { useState } from 'react';
import { Copy, Download, RotateCcw, X } from 'lucide-react';
import { GANG_MEMBERS, getApproachById, getRoleById } from '../data/campData';
import { BlackwaterApproachId, JournalEntry, MemberId, RoleAssignment } from '../types/story';

interface JournalModalProps {
  open: boolean;
  onClose: () => void;
  assignments: Record<MemberId, RoleAssignment>;
  journalEntries: JournalEntry[];
  selectedApproachId: BlackwaterApproachId;
  onResetAll: () => void;
}

export function JournalModal({
  open,
  onClose,
  assignments,
  journalEntries,
  selectedApproachId,
  onResetAll,
}: JournalModalProps) {
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const approach = getApproachById(selectedApproachId);

  const exportText = [
    'VAN DER LINDE ÇETESİ — 1882 KAMP GÜNLÜĞÜ',
    'Anlatıcı: Arthur Morgan (19 yaşında) · Blackwater Öncesi Dinlenme Aşaması',
    '',
    '1. ÇETE ÜYELERİ VE ROLLERİ (1899 − 17 Yıl)',
    ...GANG_MEMBERS.map((m) => {
      const a = assignments[m.id];
      const r = getRoleById(a.roleId);
      return `- ${m.name} (${m.age1882} yaş / ${m.birthYear} doğumlu) — Rol: ${r.title}\n  Görev Notu: ${a.customNote || r.campDuty}`;
    }),
    '',
    `2. BLACKWATER TASLAK YAKLAŞIMI: ${approach.title} (${approach.riskLabel})`,
    approach.description,
    '',
    '3. ARTHUR’UN GÜNLÜK KAYITLARI',
    ...journalEntries.map(
      (entry) => `[${entry.dateLabel}] ${entry.title}\n${entry.body}`
    ),
  ].join('\n');

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(exportText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  }

  function handleDownload() {
    const blob = new Blob([exportText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'van-der-linde-1882-gunluk.txt';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="journal-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[88vh] flex flex-col bg-[var(--t-surface)] border border-[var(--t-border-strong)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[var(--t-border)] px-6 py-5">
          <div>
            <p className="font-mono text-xs text-[var(--t-highlight)]">Arşiv Kaydı · 1882</p>
            <h2
              id="journal-modal-title"
              className="mt-1 font-display text-2xl font-semibold text-[var(--t-text)]"
            >
              Arthur Morgan’ın Kamp Günlüğü
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="p-2 text-[var(--t-text-soft)] hover:text-[var(--t-text)] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-8">
          <div>
            <h3 className="font-mono text-xs text-[var(--t-muted)] mb-3">
              Onaylı Kamp Rolleri (4 Kişi)
            </h3>
            <ul className="divide-y divide-[var(--t-border)] border-y border-[var(--t-border)] text-sm">
              {GANG_MEMBERS.map((member) => {
                const a = assignments[member.id];
                const role = getRoleById(a.roleId);
                return (
                  <li
                    key={member.id}
                    className="py-3 flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1"
                  >
                    <span className="text-[var(--t-text)] font-medium">
                      {member.name}{' '}
                      <span className="font-mono text-xs text-[var(--t-muted)] tabular-nums">
                        ({member.age1882} yaş)
                      </span>
                    </span>
                    <span className="text-xs text-[var(--t-highlight)]">{role.title}</span>
                  </li>
                );
              })}
            </ul>
          </div>

          <div>
            <h3 className="font-mono text-xs text-[var(--t-muted)] mb-3">
              Blackwater Durumu · {approach.title}
            </h3>
            <p className="text-sm leading-relaxed text-[var(--t-text-soft)]">{approach.description}</p>
          </div>

          <div>
            <h3 className="font-mono text-xs text-[var(--t-muted)] mb-3">
              Günlük Sayfaları ({journalEntries.length})
            </h3>
            <div className="space-y-5">
              {journalEntries.map((entry) => (
                <article key={entry.id} className="border-t border-[var(--t-border)] pt-4">
                  <p className="font-mono text-[11px] text-[var(--t-muted)]">
                    {entry.dateLabel} · {entry.source === 'custom' ? 'Özel Not' : 'Hikaye Kararı'}
                  </p>
                  <h4 className="mt-1 font-display text-lg text-[var(--t-text)]">{entry.title}</h4>
                  <p className="mt-2 text-[15px] leading-[1.75] text-[var(--t-text-soft)]">{entry.body}</p>
                </article>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--t-border)] px-6 py-4 bg-[var(--t-bg)]">
          <button
            type="button"
            onClick={onResetAll}
            className="inline-flex items-center gap-2 text-xs text-[var(--t-text-soft)] hover:text-[var(--t-warning)] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Tüm Kaydı Sıfırla
          </button>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-2 border border-[var(--t-border-strong)] px-4 py-2 text-xs text-[var(--t-text)] hover:border-[var(--t-highlight)] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Copy className="h-3.5 w-3.5" />
              {copied ? 'Kopyalandı' : 'Metni Kopyala'}
            </button>
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center gap-2 bg-[var(--t-accent)] px-4 py-2 text-xs font-medium text-[var(--t-accent-text)] hover:bg-[var(--t-accent-hover)] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" />
              İndir (.txt)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
