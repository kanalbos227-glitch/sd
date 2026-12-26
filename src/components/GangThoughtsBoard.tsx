import { useState } from 'react';
import { getMemberById, getRoleById } from '../data/campData';
import { MemberId } from '../types/story';
import { MemberThoughtsProfile } from '../utils/relations';

interface GangThoughtsBoardProps {
  profiles: MemberThoughtsProfile[];
  initialSpeakerId?: MemberId;
  compact?: boolean;
}

export function GangThoughtsBoard({
  profiles,
  initialSpeakerId = 'arthur',
  compact = false,
}: GangThoughtsBoardProps) {
  const [viewMode, setViewMode] = useState<'single' | 'matrix'>('single');
  const [selectedSpeakerId, setSelectedSpeakerId] = useState<MemberId>(initialSpeakerId);

  const activeProfile =
    profiles.find((p) => p.member.id === selectedSpeakerId) ?? profiles[0];

  if (!activeProfile) return null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-[var(--t-border)] pb-4">
        <div>
          <p className="font-mono text-xs text-[var(--t-highlight)]">
            Çete İçi Görüş Defteri · Arthur Dahil 4 Üye
          </p>
          <p className="mt-1 text-sm text-[var(--t-text-soft)]">
            Her üyenin hem sana (Arthur) hem de diğer iki çete arkadaşına karşı güncel düşüncesi.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Görünüm modu"
          className="inline-flex items-center gap-1 bg-[var(--t-bg)] p-1 border border-[var(--t-border)] shrink-0 self-start sm:self-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'single'}
            onClick={() => setViewMode('single')}
            className={`px-3 py-1.5 font-mono text-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              viewMode === 'single'
                ? 'bg-[var(--t-accent)] text-[var(--t-accent-text)]'
                : 'text-[var(--t-text-soft)] hover:text-[var(--t-text)] hover:bg-[var(--t-surface-hover)]'
            }`}
          >
            Kişi Seçerek Bak
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'matrix'}
            onClick={() => setViewMode('matrix')}
            className={`px-3 py-1.5 font-mono text-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              viewMode === 'matrix'
                ? 'bg-[var(--t-accent)] text-[var(--t-accent-text)]'
                : 'text-[var(--t-text-soft)] hover:text-[var(--t-text)] hover:bg-[var(--t-surface-hover)]'
            }`}
          >
            Hepsini Bir Arada Gör (4×3)
          </button>
        </div>
      </div>

      {viewMode === 'single' ? (
        <div className="space-y-6">
          <div
            role="tablist"
            aria-label="Düşüncesi gösterilen çete üyesi"
            className="grid grid-cols-2 sm:grid-cols-4 gap-2"
          >
            {profiles.map((profile) => {
              const isSelected = profile.member.id === activeProfile.member.id;
              const isPlayer = profile.member.id === 'arthur';
              return (
                <button
                  key={profile.member.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setSelectedSpeakerId(profile.member.id)}
                  className={`flex items-center gap-2.5 p-2.5 border text-left transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-[var(--t-highlight)] bg-[var(--t-surface-hover)]'
                      : 'border-[var(--t-border)] bg-[var(--t-surface)] hover:border-[var(--t-border-strong)]'
                  }`}
                >
                  <img
                    src={profile.member.portraitUrl}
                    alt={profile.member.name}
                    referrerPolicy="no-referrer"
                    className="h-9 w-9 object-cover object-top border border-[var(--t-border-strong)] shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-[var(--t-text)] truncate">
                      {profile.member.name.split(' ')[0]}
                      {isPlayer ? ' (Sen)' : ''}
                    </p>
                    <p className="font-mono text-[10px] text-[var(--t-muted)] tabular-nums truncate">
                      {profile.member.age1882} yaş
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="border border-[var(--t-border)] bg-[var(--t-bg-alt)] p-5 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--t-border)] pb-4">
              <div className="flex items-center gap-3.5">
                <img
                  src={activeProfile.member.portraitUrl}
                  alt={activeProfile.member.name}
                  referrerPolicy="no-referrer"
                  className="h-12 w-12 object-cover object-top border border-[var(--t-border-strong)] shrink-0"
                />
                <div>
                  <h3 className="font-display text-lg text-[var(--t-text)]">
                    {activeProfile.member.name}
                    {activeProfile.member.id === 'arthur' ? ' · Senin Karakterin' : ''}
                  </h3>
                  <p className="font-mono text-[11px] text-[var(--t-muted)] tabular-nums">
                    {activeProfile.member.age1882} yaşında ·{' '}
                    {getRoleById(activeProfile.roleId).title}
                  </p>
                </div>
              </div>
              <span className="font-mono text-[11px] text-[var(--t-highlight)]">
                {activeProfile.member.id === 'arthur'
                  ? 'Arthur’un diğer üçüne bakışı'
                  : 'Sana (Arthur) ve diğer ikisine bakışı'}
              </span>
            </div>

            <div className="divide-y divide-[var(--t-border)]">
              {activeProfile.thoughts.map((item) => {
                const target = getMemberById(item.targetId);
                const isLow = item.score < 40;
                const isOverHundred = item.score > 100;
                const barPct = Math.min(100, Math.round((item.score / 150) * 100));

                return (
                  <div key={item.targetId} className="py-4 first:pt-0 last:pb-0 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <img
                          src={target.portraitUrl}
                          alt={target.name}
                          referrerPolicy="no-referrer"
                          className="h-8 w-8 object-cover object-top border border-[var(--t-border-strong)] shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-[var(--t-text)] truncate">
                            {target.name}
                            {item.targetIsPlayer ? ' · Sana Karşı (Arthur)' : ''}
                          </p>
                          <p className="font-mono text-[10px] text-[var(--t-muted)] tabular-nums">
                            {target.age1882} yaş · {item.statusLabel}
                          </p>
                        </div>
                      </div>

                      <span
                        className={`font-mono text-xs tabular-nums shrink-0 ${
                          isLow
                            ? 'text-[var(--t-warning)]'
                            : isOverHundred
                              ? 'text-[var(--t-highlight)] font-semibold'
                              : 'text-[var(--t-text-soft)]'
                        }`}
                      >
                        %{item.score} / %150
                      </span>
                    </div>

                    <div className="relative h-1.5 w-full bg-[var(--t-border)] overflow-hidden">
                      <div
                        className={`h-full transition-all duration-300 ${
                          isLow ? 'bg-[var(--t-accent)]' : 'bg-[var(--t-highlight)]'
                        }`}
                        style={{ width: `${barPct}%` }}
                      />
                      <span
                        aria-hidden="true"
                        title="%100 sınırı"
                        className="absolute top-0 bottom-0 left-[66.67%] w-px bg-[var(--t-bg)]/80"
                      />
                    </div>

                    <p className="text-sm leading-relaxed text-[var(--t-text)]">
                      “{item.thought}”
                    </p>

                    {item.roleNote && (
                      <p className="font-mono text-[11px] text-[var(--t-muted)]">
                        Rol etkisi: {item.roleNote}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        <div className={`grid grid-cols-1 ${compact ? 'gap-5' : 'lg:grid-cols-2 gap-6'}`}>
          {profiles.map((profile) => {
            const isPlayer = profile.member.id === 'arthur';
            return (
              <div
                key={profile.member.id}
                className="border border-[var(--t-border)] bg-[var(--t-bg-alt)] p-5 space-y-4"
              >
                <div className="flex items-center justify-between gap-3 border-b border-[var(--t-border)] pb-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={profile.member.portraitUrl}
                      alt={profile.member.name}
                      referrerPolicy="no-referrer"
                      className="h-10 w-10 object-cover object-top border border-[var(--t-border-strong)] shrink-0"
                    />
                    <div className="min-w-0">
                      <h3 className="font-display text-base text-[var(--t-text)] truncate">
                        {profile.member.name}
                        {isPlayer ? ' (Sen)' : ''}
                      </h3>
                      <p className="font-mono text-[11px] text-[var(--t-muted)] tabular-nums truncate">
                        {profile.member.age1882} yaş · {getRoleById(profile.roleId).title}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="divide-y divide-[var(--t-border)]">
                  {profile.thoughts.map((item) => {
                    const target = getMemberById(item.targetId);
                    const isOverHundred = item.score > 100;
                    const isLow = item.score < 40;
                    return (
                      <div key={item.targetId} className="py-3 first:pt-0 last:pb-0 space-y-1.5">
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="text-xs font-medium text-[var(--t-text)]">
                            → {target.name.split(' ')[0]}
                            {item.targetIsPlayer ? ' (Sana Karşı)' : ''}
                          </span>
                          <span
                            className={`font-mono text-[11px] tabular-nums shrink-0 ${
                              isLow
                                ? 'text-[var(--t-warning)]'
                                : isOverHundred
                                  ? 'text-[var(--t-highlight)] font-semibold'
                                  : 'text-[var(--t-muted)]'
                            }`}
                          >
                            %{item.score} · {item.statusLabel}
                          </span>
                        </div>
                        <p className="text-xs leading-relaxed text-[var(--t-text-soft)]">
                          “{item.thought}”
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
