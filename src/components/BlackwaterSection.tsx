import { useState, type FormEvent } from 'react';
import {
  BLACKWATER_APPROACHES,
  GANG_MEMBERS,
  getApproachById,
  getRoleById,
} from '../data/campData';
import { BlackwaterApproachId, MemberId, RoleAssignment } from '../types/story';

interface BlackwaterSectionProps {
  selectedApproachId: BlackwaterApproachId;
  onSelectApproach: (id: BlackwaterApproachId) => void;
  assignments: Record<MemberId, RoleAssignment>;
  onAddJournalNote: (title: string, body: string) => void;
}

export function BlackwaterSection({
  selectedApproachId,
  onSelectApproach,
  assignments,
  onAddJournalNote,
}: BlackwaterSectionProps) {
  const [noteTitle, setNoteTitle] = useState('');
  const [noteBody, setNoteBody] = useState('');
  const [savedFeedback, setSavedFeedback] = useState(false);

  const activeApproach = getApproachById(selectedApproachId);
  const assignedRoleIds = GANG_MEMBERS.map((m) => assignments[m.id].roleId);

  const matchedRoles = activeApproach.requiredRoles.filter((rid) =>
    assignedRoleIds.includes(rid)
  );
  const missingRoles = activeApproach.requiredRoles.filter(
    (rid) => !assignedRoleIds.includes(rid)
  );

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const cleanTitle = noteTitle.trim();
    const cleanBody = noteBody.trim();
    if (!cleanTitle || !cleanBody) return;
    onAddJournalNote(cleanTitle, cleanBody);
    setNoteTitle('');
    setNoteBody('');
    setSavedFeedback(true);
    window.setTimeout(() => setSavedFeedback(false), 3000);
  }

  return (
    <section id="blackwater" className="bg-[var(--t-bg)] py-20">
      <div className="mx-auto max-w-6xl px-6">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 border-b border-[var(--t-border)] pb-6">
          <div>
            <p className="font-mono text-xs tracking-[0.06em] text-[var(--t-highlight)]">
              İlk Büyük Hedef · Şu An Dinlenme Aşaması
            </p>
            <h2 className="mt-2 font-display text-3xl font-semibold text-[var(--t-text)]">
              Blackwater Hazırlık Dosyası
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-[var(--t-text-soft)]">
            Soygun henüz başlamadı. Burada hangi yaklaşımın kamptaki rol dağılımına en
            uygun olduğunu deneyebilir ve kendi hikaye sahneni Arthur’un günlüğüne
            ekleyebilirsin.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 lg:grid-cols-[1.15fr_0.85fr] gap-12 items-start">
          <div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {BLACKWATER_APPROACHES.map((approach) => {
                const isSelected = approach.id === selectedApproachId;
                return (
                  <button
                    key={approach.id}
                    type="button"
                    onClick={() => onSelectApproach(approach.id)}
                    className={`text-left p-5 border transition-colors cursor-pointer flex flex-col h-full ${
                      isSelected
                        ? 'bg-[var(--t-surface-hover)] border-[var(--t-highlight)]'
                        : 'bg-[var(--t-bg-alt)] border-[var(--t-border)] hover:border-[var(--t-muted)]'
                    }`}
                  >
                    <p className="font-mono text-[11px] text-[var(--t-muted)]">
                      {approach.phaseLabel} · {approach.riskLabel}
                    </p>
                    <h3 className="mt-2 font-display text-lg text-[var(--t-text)]">
                      {approach.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[var(--t-text-soft)] flex-1">
                      {approach.description}
                    </p>
                    <p className="mt-4 pt-3 border-t border-[var(--t-border)] font-mono text-[11px] text-[var(--t-highlight)]">
                      {isSelected ? 'Seçili Taslak · ' : ''}
                      {approach.estimatedWindow}
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="mt-8 border border-[var(--t-border)] bg-[var(--t-bg-alt)] p-6">
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--t-border)] pb-3">
                <h3 className="font-display text-xl text-[var(--t-text)]">
                  Seçili Planın Rol Uyum Raporu
                </h3>
                <span className="font-mono text-xs text-[var(--t-highlight)]">
                  {matchedRoles.length} / {activeApproach.requiredRoles.length} rol hazır
                </span>
              </div>

              <dl className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm">
                <div>
                  <dt className="font-mono text-xs text-[var(--t-muted)]">Hazır Olan Roller</dt>
                  <dd className="mt-1.5 text-[var(--t-text)] leading-relaxed">
                    {matchedRoles.length > 0
                      ? matchedRoles.map((rid) => getRoleById(rid).title).join(' · ')
                      : 'Henüz uygun rol atanmadı'}
                  </dd>
                </div>
                <div>
                  <dt className="font-mono text-xs text-[var(--t-muted)]">Eksik Kalan Roller</dt>
                  <dd className="mt-1.5 text-[var(--t-warning)] leading-relaxed">
                    {missingRoles.length > 0
                      ? missingRoles.map((rid) => getRoleById(rid).title).join(' · ')
                      : 'Eksik rol yok — taslak tam uyumlu'}
                  </dd>
                </div>
              </dl>

              <p className="mt-4 pt-4 border-t border-[var(--t-border)] font-mono text-xs text-[var(--t-text-soft)] tabular-nums">
                Plan Etkisi: Gizlilik {activeApproach.stealthModifier >= 0 ? '+' : ''}
                {activeApproach.stealthModifier} · Hazırlık{' '}
                {activeApproach.readinessModifier >= 0 ? '+' : ''}
                {activeApproach.readinessModifier} · Zamanlama: {activeApproach.estimatedWindow}
              </p>
            </div>
          </div>

          <form
            onSubmit={handleSubmit}
            className="border border-[var(--t-border)] bg-[var(--t-bg-alt)] p-6 space-y-5"
          >
            <div className="border-b border-[var(--t-border)] pb-4">
              <p className="font-mono text-xs text-[var(--t-highlight)]">Arthur’un Defteri</p>
              <h3 className="mt-1 font-display text-xl text-[var(--t-text)]">
                Kendi Sahneni veya Notunu Ekle
              </h3>
              <p className="mt-1.5 text-sm text-[var(--t-text-soft)]">
                Kampta geçen bir sohbeti, kimin kime nasıl davrandığını ya da Blackwater
                fikrini günlüğe yaz; kayıt tarayıcında saklanır.
              </p>
            </div>

            <div>
              <label htmlFor="custom-note-title" className="block font-mono text-xs text-[var(--t-muted)] mb-1.5">
                Sahne veya Not Başlığı
              </label>
              <input
                id="custom-note-title"
                type="text"
                required
                value={noteTitle}
                onChange={(e) => setNoteTitle(e.target.value)}
                placeholder="Örn: Akşam Yemeğinde Dutch ve Hosea"
                className="w-full h-11 bg-[var(--t-bg)] border border-[var(--t-border-strong)] px-3 text-sm text-[var(--t-text)] placeholder:text-[var(--t-muted)] focus:border-[var(--t-highlight)]"
              />
            </div>

            <div>
              <label htmlFor="custom-note-body" className="block font-mono text-xs text-[var(--t-muted)] mb-1.5">
                Günlük Metni
              </label>
              <textarea
                id="custom-note-body"
                required
                rows={6}
                value={noteBody}
                onChange={(e) => setNoteBody(e.target.value)}
                placeholder="Arthur’un gözünden o akşam kampta neler yaşandı..."
                className="w-full bg-[var(--t-bg)] border border-[var(--t-border-strong)] p-3 text-sm leading-relaxed text-[var(--t-text)] placeholder:text-[var(--t-muted)] focus:border-[var(--t-highlight)] resize-y"
              />
            </div>

            <div className="flex items-center justify-between gap-4">
              <button
                type="submit"
                className="bg-[var(--t-accent)] px-5 py-2.5 text-xs font-medium tracking-[0.04em] text-[var(--t-accent-text)] hover:bg-[var(--t-accent-hover)] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Günlüğe Kaydet
              </button>
              {savedFeedback && (
                <span className="font-mono text-xs text-[var(--t-highlight)]">
                  Arthur’un günlüğüne eklendi.
                </span>
              )}
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}
