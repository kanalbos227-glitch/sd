import { Check, Lock, RotateCcw, Unlock } from 'lucide-react';
import {
  CAMP_ROLES,
  GANG_MEMBERS,
  ROLE_EVALUATIONS,
  getRoleById,
} from '../data/campData';
import { CampRoleId, MemberId, RoleAssignment } from '../types/story';

interface RoleAssignmentSectionProps {
  assignments: Record<MemberId, RoleAssignment>;
  charterLocked: boolean;
  onChangeRole: (memberId: MemberId, roleId: CampRoleId) => void;
  onChangeNote: (memberId: MemberId, note: string) => void;
  onApplyRecommended: () => void;
  onToggleLock: () => void;
}

export function RoleAssignmentSection({
  assignments,
  charterLocked,
  onChangeRole,
  onChangeNote,
  onApplyRecommended,
  onToggleLock,
}: RoleAssignmentSectionProps) {
  const roleUsageCounts: Record<string, number> = {};
  for (const member of GANG_MEMBERS) {
    const rid = assignments[member.id].roleId;
    roleUsageCounts[rid] = (roleUsageCounts[rid] ?? 0) + 1;
  }

  const duplicateRoleNames = Object.entries(roleUsageCounts)
    .filter(([, count]) => count > 1)
    .map(([roleId]) => getRoleById(roleId).title);

  const hasCaution = GANG_MEMBERS.some((member) =>
    member.cautionRoleIds.includes(assignments[member.id].roleId)
  );

  return (
    <section id="rol-dagilimi" className="border-b border-[var(--t-border)] bg-[var(--t-bg-alt)] py-20">
      <div className="mx-auto max-w-6xl px-6">
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6 border-b border-[var(--t-border)] pb-6">
          <div>
            <p className="font-mono text-xs tracking-[0.06em] text-[var(--t-highlight)]">
              Kamp Düzeni · Görev ve Sorumluluk Tablosu
            </p>
            <h2 className="mt-2 font-display text-3xl font-semibold text-[var(--t-text)]">
              Kampta Herkesin Rolünü Belirle
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[var(--t-text-soft)]">
              Dinlenme aşamasının asıl amacı bu: Blackwater’a inmeden önce dört kişinin de
              kamptaki görevini kesinleştirmek. Her seçimin yaşa ve mizaca göre etkisini
              anında görebilir, özel görev notu yazabilirsin.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onApplyRecommended}
              disabled={charterLocked}
              className="inline-flex items-center gap-2 border border-[var(--t-border-strong)] bg-[var(--t-bg)] px-4 py-2 text-xs text-[var(--t-text)] hover:border-[var(--t-highlight)] disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Önerilen Dağılımı Yükle
            </button>
            <button
              type="button"
              onClick={onToggleLock}
              className="inline-flex items-center gap-2 bg-[var(--t-accent)] px-4 py-2 text-xs font-medium text-[var(--t-accent-text)] hover:bg-[var(--t-accent-hover)] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {charterLocked ? (
                <>
                  <Unlock className="h-3.5 w-3.5" />
                  Düzenlemeye Aç
                </>
              ) : (
                <>
                  <Lock className="h-3.5 w-3.5" />
                  Rolleri Onayla
                </>
              )}
            </button>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-mono">
          <span className={charterLocked ? 'text-[var(--t-highlight)]' : 'text-[var(--t-text-soft)]'}>
            Durum: {charterLocked ? 'Onaylandı ve Kilitlendi' : 'Düzenlenebilir Taslak'}
          </span>
          <span className={duplicateRoleNames.length > 0 ? 'text-[var(--t-warning)]' : 'text-[var(--t-text-soft)]'}>
            {duplicateRoleNames.length > 0
              ? `Çakışan rol: ${duplicateRoleNames.join(', ')}`
              : 'Çakışma yok · Tüm üyeler farklı rolde'}
          </span>
          <span className={hasCaution ? 'text-[var(--t-warning)]' : 'text-[var(--t-text-soft)]'}>
            {hasCaution
              ? 'Yaş veya karakter uyarısı mevcut'
              : 'Tüm roller yaş ve mizaca uygun'}
          </span>
        </div>

        <div className="mt-8 divide-y divide-[var(--t-border)] border-y border-[var(--t-border)]">
          {GANG_MEMBERS.map((member) => {
            const current = assignments[member.id];
            const role = getRoleById(current.roleId);
            const isCaution = member.cautionRoleIds.includes(current.roleId);
            const isRecommended = member.recommendedRoleIds.includes(current.roleId);
            const isDuplicate = (roleUsageCounts[current.roleId] ?? 0) > 1;
            const evaluation =
              ROLE_EVALUATIONS[`${member.id}:${current.roleId}`] ??
              `${member.name} bu görevde (${role.title}) kamp düzenine ${role.riskLevel.toLowerCase()} riskle katkı verir.`;

            return (
              <div
                key={member.id}
                className="py-6 grid grid-cols-1 lg:grid-cols-[240px_280px_1fr] gap-6 items-start"
              >
                <div>
                  <p className="font-mono text-[11px] text-[var(--t-muted)] tabular-nums">
                    {member.age1882} yaşında · {member.birthYear} doğumlu
                  </p>
                  <h3 className="mt-1 font-display text-xl text-[var(--t-text)]">{member.name}</h3>
                  <p className="mt-1 text-xs text-[var(--t-text-soft)]">{member.nickname}</p>
                </div>

                <div>
                  <label
                    htmlFor={`role-${member.id}`}
                    className="block font-mono text-[11px] text-[var(--t-muted)] mb-1.5"
                  >
                    Kamptaki Rolü
                  </label>
                  <select
                    id={`role-${member.id}`}
                    disabled={charterLocked}
                    value={current.roleId}
                    onChange={(e) => onChangeRole(member.id, e.target.value as CampRoleId)}
                    className="w-full h-11 bg-[var(--t-bg)] border border-[var(--t-border-strong)] px-3 text-sm text-[var(--t-text)] focus:border-[var(--t-highlight)] disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
                  >
                    {CAMP_ROLES.map((opt) => (
                      <option key={opt.id} value={opt.id} className="bg-[var(--t-bg)] text-[var(--t-text)]">
                        {opt.title}
                      </option>
                    ))}
                  </select>
                  <p className="mt-2 font-mono text-[11px] text-[var(--t-muted)] tabular-nums">
                    Moral {role.moraleDelta >= 0 ? '+' : ''}
                    {role.moraleDelta} · Gizlilik {role.stealthDelta >= 0 ? '+' : ''}
                    {role.stealthDelta} · Risk: {role.riskLevel}
                  </p>
                </div>

                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-3 text-xs">
                    <span
                      className={`font-mono ${
                        isCaution
                          ? 'text-[var(--t-warning)]'
                          : isRecommended
                          ? 'text-[var(--t-highlight)]'
                          : 'text-[var(--t-text-soft)]'
                      }`}
                    >
                      {isCaution ? (
                        'Dikkat / Uyarı'
                      ) : isRecommended ? (
                        <span className="inline-flex items-center gap-1">
                          <Check className="h-3.5 w-3.5" />
                          Önerilen Uyum
                        </span>
                      ) : (
                        'Nötr Uyum'
                      )}
                    </span>
                    {isDuplicate && (
                      <span className="font-mono text-[var(--t-warning)]">· Aynı rol birden fazla kişide</span>
                    )}
                  </div>
                  <p className="text-sm leading-relaxed text-[var(--t-text-soft)]">{evaluation}</p>

                  <div>
                    <label
                      htmlFor={`note-${member.id}`}
                      className="block font-mono text-[11px] text-[var(--t-muted)] mb-1"
                    >
                      Özel Görev Notu
                    </label>
                    <input
                      id={`note-${member.id}`}
                      type="text"
                      disabled={charterLocked}
                      value={current.customNote}
                      onChange={(e) => onChangeNote(member.id, e.target.value)}
                      placeholder="Bu karakterin kamptaki özel sorumluluğunu yaz..."
                      className="w-full h-10 bg-[var(--t-bg)] border border-[var(--t-border)] px-3 text-sm text-[var(--t-text)] placeholder:text-[var(--t-muted)] focus:border-[var(--t-highlight)] disabled:opacity-60 disabled:cursor-not-allowed"
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {CAMP_ROLES.map((role) => (
            <div key={role.id} className="border-t border-[var(--t-border)] pt-4">
              <div className="flex items-baseline justify-between gap-2">
                <h4 className="font-display text-sm font-medium text-[var(--t-text)]">{role.title}</h4>
                <span className="font-mono text-[11px] text-[var(--t-muted)] shrink-0">
                  {role.riskLevel}
                </span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-[var(--t-text-soft)]">{role.shortDesc}</p>
              <p className="mt-2 text-xs leading-relaxed text-[var(--t-muted)]">{role.blackwaterImpact}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
