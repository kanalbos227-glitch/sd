import { useMemo, useState, type FormEvent } from 'react';
import { Check } from 'lucide-react';
import {
  CAMP_RULES,
  GANG_HORSES,
  HERALD_ARTICLES,
  INTEL_LOCATIONS,
  SUPPLY_ACTIONS,
} from '../data/archiveData';
import { GANG_MEMBERS, getMemberById, getRoleById } from '../data/campData';
import { computeCampRelations, MemberThoughtsProfile } from '../utils/relations';
import { GangThoughtsBoard } from './GangThoughtsBoard';
import {
  CustomChoiceResponse,
  MemberId,
  RoleAssignment,
  StoryScene,
  SupplyLevels,
} from '../types/story';

type ArchiveTabId = 'relations' | 'ledger' | 'horses' | 'intel' | 'code' | 'gazette';

interface CampExtrasSectionProps {
  strongboxBalance: number;
  supplyLevels: SupplyLevels;
  scoutedLocationIds: string[];
  assignments: Record<MemberId, RoleAssignment>;
  scenes: StoryScene[];
  choicesByScene: Record<string, string>;
  customResponsesByScene: Record<string, CustomChoiceResponse>;
  onBuySupply: (key: keyof SupplyLevels, cost: number, amount: number) => void;
  onDonateStrongbox: (amount: number) => void;
  onToggleScouted: (locationId: string) => void;
  thoughtProfiles: MemberThoughtsProfile[];
}

const ARCHIVE_TABS: Array<{ id: ArchiveTabId; label: string }> = [
  { id: 'relations', label: 'Karakter İlişkileri' },
  { id: 'ledger', label: 'Kamp Kasası' },
  { id: 'horses', label: 'Atlar ve Ekipman' },
  { id: 'intel', label: 'Bölge İpuçları' },
  { id: 'code', label: 'Kamp Kuralları' },
  { id: 'gazette', label: '1882 Gazetesi' },
];

export function CampExtrasSection({
  strongboxBalance,
  supplyLevels,
  scoutedLocationIds,
  assignments,
  scenes,
  choicesByScene,
  customResponsesByScene,
  onBuySupply,
  onDonateStrongbox,
  onToggleScouted,
  thoughtProfiles,
}: CampExtrasSectionProps) {
  const [activeTab, setActiveTab] = useState<ArchiveTabId>('relations');
  const [donationInput, setDonationInput] = useState('15');
  const [feedback, setFeedback] = useState<string | null>(null);

  const memberTrust = useMemo(
    () =>
      computeCampRelations(
        assignments,
        scenes,
        choicesByScene,
        customResponsesByScene
      ),
    [assignments, scenes, choicesByScene, customResponsesByScene]
  );

  function showNotice(msg: string) {
    setFeedback(msg);
    window.setTimeout(() => setFeedback(null), 2600);
  }

  function handleDonate(e: FormEvent) {
    e.preventDefault();
    const amount = Math.round(Number(donationInput));
    if (!Number.isFinite(amount) || amount <= 0) return;
    onDonateStrongbox(amount);
    showNotice(`Ortak kasaya $${amount} eklendi.`);
  }

  function handlePurchase(key: keyof SupplyLevels, label: string, cost: number, amount: number) {
    if (strongboxBalance < cost) {
      showNotice('Kasada yeterli para yok.');
      return;
    }
    if (supplyLevels[key] >= 100) {
      showNotice(`${label} zaten tamamen dolu.`);
      return;
    }
    onBuySupply(key, cost, amount);
    showNotice(`${label} yenilendi (-$${cost}).`);
  }

  return (
    <section id="kamp-arsivi" className="border-b border-[var(--t-border)] bg-[var(--t-bg-deep)] py-20">
      <div className="mx-auto max-w-6xl px-6">
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6 border-b border-[var(--t-border)] pb-6">
          <div>
            <p className="font-mono text-xs tracking-[0.06em] text-[var(--t-highlight)]">
              Kamp Arşivi · Dinlenme Aşaması Detayları
            </p>
            <h2 className="mt-2 font-display text-3xl font-semibold text-[var(--t-text)]">
              Kampta İnceleyecek Diğer Kayıtlar
            </h2>
          </div>

          <div
            role="tablist"
            aria-label="Kamp arşivi sekmeleri"
            className="flex flex-wrap items-center gap-1 bg-[var(--t-bg)] p-1 border border-[var(--t-border)]"
          >
            {ARCHIVE_TABS.map((tab) => {
              const isActive = tab.id === activeTab;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3 py-1.5 font-mono text-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-[var(--t-accent)] text-[var(--t-accent-text)]'
                      : 'text-[var(--t-text-soft)] hover:text-[var(--t-text)] hover:bg-[var(--t-surface-hover)]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {activeTab === 'relations' && (
          <div className="mt-10 space-y-10">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {memberTrust.individualCards.map(({ member, score, statusLabel }) => {
                const barPct = Math.min(100, Math.round((score / 150) * 100));
                const isOverHundred = score > 100;
                return (
                  <div
                    key={member.id}
                    className="border border-[var(--t-border)] bg-[var(--t-bg-alt)] p-5 flex items-center gap-4"
                  >
                    <img
                      src={member.portraitUrl}
                      alt={member.name}
                      referrerPolicy="no-referrer"
                      className="h-16 w-16 object-cover object-top border border-[var(--t-border-strong)] shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="font-mono text-[11px] text-[var(--t-muted)]">
                        Arthur’la Bağ · {member.age1882} yaş
                      </p>
                      <h3 className="font-display text-lg text-[var(--t-text)] truncate">
                        {member.name}
                      </h3>
                      <div className="relative mt-2 h-1.5 w-full bg-[var(--t-border)] overflow-hidden">
                        <div
                          className="h-full bg-[var(--t-highlight)] transition-all duration-300"
                          style={{ width: `${barPct}%` }}
                        />
                        <span
                          aria-hidden="true"
                          title="%100 sınırı"
                          className="absolute top-0 bottom-0 left-[66.67%] w-px bg-[var(--t-bg)]/80"
                        />
                      </div>
                      <p
                        className={`mt-1.5 font-mono text-[11px] text-[var(--t-highlight)] tabular-nums ${
                          isOverHundred ? 'font-semibold' : ''
                        }`}
                      >
                        %{score} / %150 · {statusLabel}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="divide-y divide-[var(--t-border)] border-y border-[var(--t-border)]">
              {memberTrust.pairs.map((pair) => {
                const fromMember = getMemberById(pair.fromId);
                const toMember = getMemberById(pair.toId);
                const isLow = pair.score < 40;
                const isOverHundred = pair.score > 100;
                const barPct = Math.min(100, Math.round((pair.score / 150) * 100));
                return (
                  <div
                    key={pair.id}
                    className="py-6 grid grid-cols-1 lg:grid-cols-[260px_1fr_220px] gap-5 items-center"
                  >
                    <div>
                      <p className="font-display text-lg text-[var(--t-text)]">
                        {fromMember.name.split(' ')[0]} &amp; {toMember.name.split(' ')[0]}
                      </p>
                      <p className="mt-0.5 font-mono text-[11px] text-[var(--t-muted)]">
                        {pair.trendHint}
                      </p>
                    </div>

                    <p className="text-sm leading-relaxed text-[var(--t-text-soft)]">{pair.dynamicNote}</p>

                    <div className="space-y-1.5">
                      <div className="flex items-baseline justify-between gap-2 font-mono text-xs">
                        <span
                          className={`${
                            isLow ? 'text-[var(--t-warning)]' : 'text-[var(--t-highlight)]'
                          } ${isOverHundred ? 'font-semibold' : ''}`}
                        >
                          {pair.statusLabel}
                        </span>
                        <span className="text-[var(--t-text)] tabular-nums">
                          %{pair.score} / %150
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
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="pt-4">
              <GangThoughtsBoard profiles={thoughtProfiles} />
            </div>
          </div>
        )}

        {activeTab === 'ledger' && (
          <div className="mt-10 grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-10 items-start">
            <div className="border border-[var(--t-border)] bg-[var(--t-surface)] p-6 space-y-6">
              <div>
                <p className="font-mono text-xs text-[var(--t-muted)]">Ortak Kamp Kasası</p>
                <p className="mt-2 font-display text-4xl text-[var(--t-text)] tabular-nums">
                  ${strongboxBalance}
                </p>
                <p className="mt-1 text-xs text-[var(--t-text-soft)]">
                  Blackwater öncesi acil erzak ve mühimmat fonu
                </p>
              </div>

              <form onSubmit={handleDonate} className="border-t border-[var(--t-border)] pt-5 space-y-3">
                <label
                  htmlFor="strongbox-amount"
                  className="block font-mono text-xs text-[var(--t-muted)]"
                >
                  Kasaya Para Ekle ($)
                </label>
                <div className="flex gap-2">
                  <input
                    id="strongbox-amount"
                    type="number"
                    min={1}
                    max={500}
                    value={donationInput}
                    onChange={(e) => setDonationInput(e.target.value)}
                    className="w-full h-10 bg-[var(--t-bg)] border border-[var(--t-border-strong)] px-3 font-mono text-sm text-[var(--t-text)] tabular-nums focus:border-[var(--t-highlight)]"
                  />
                  <button
                    type="submit"
                    className="bg-[var(--t-accent)] px-4 h-10 text-xs font-medium text-[var(--t-accent-text)] hover:bg-[var(--t-accent-hover)] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Ekle
                  </button>
                </div>
              </form>

              {feedback && (
                <p className="font-mono text-xs text-[var(--t-highlight)] border-t border-[var(--t-border)] pt-3">
                  {feedback}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {SUPPLY_ACTIONS.map((item) => {
                const currentVal = supplyLevels[item.key];
                const stateLabel =
                  currentVal >= 75 ? 'İyi' : currentVal >= 45 ? 'Orta' : 'Düşük';
                return (
                  <div
                    key={item.key}
                    className="border border-[var(--t-border)] bg-[var(--t-bg-alt)] p-5 flex flex-col justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-baseline justify-between gap-2">
                        <h3 className="font-display text-lg text-[var(--t-text)]">{item.label}</h3>
                        <span className="font-mono text-xs text-[var(--t-highlight)] tabular-nums shrink-0">
                          {currentVal}% · {stateLabel}
                        </span>
                      </div>
                      <div className="mt-3 h-1.5 w-full bg-[var(--t-border)]">
                        <div
                          className="h-full bg-[var(--t-highlight)] transition-all duration-300"
                          style={{ width: `${currentVal}%` }}
                        />
                      </div>
                      <p className="mt-3 text-xs leading-relaxed text-[var(--t-text-soft)]">{item.detail}</p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handlePurchase(item.key, item.label, item.cost, item.amount)}
                      className="self-start border border-[var(--t-border-strong)] bg-[var(--t-bg)] px-4 py-2 font-mono text-xs text-[var(--t-text)] hover:border-[var(--t-highlight)] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      İkmal Yap (−${item.cost})
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === 'horses' && (
          <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-6">
            {GANG_HORSES.map((item) => (
              <div
                key={item.memberId}
                className="border border-[var(--t-border)] bg-[var(--t-bg-alt)] p-6 space-y-4"
              >
                <div className="border-b border-[var(--t-border)] pb-3 flex items-baseline justify-between gap-3">
                  <div>
                    <p className="font-mono text-[11px] text-[var(--t-muted)]">{item.ownerName}</p>
                    <h3 className="mt-1 font-display text-xl text-[var(--t-text)]">{item.horseName}</h3>
                  </div>
                  <span className="font-mono text-xs text-[var(--t-highlight)] shrink-0">{item.breed}</span>
                </div>

                <dl className="space-y-2.5 text-sm">
                  <div className="flex flex-col sm:flex-row sm:gap-4">
                    <dt className="font-mono text-xs text-[var(--t-muted)] sm:w-28 shrink-0">Renk</dt>
                    <dd className="text-[var(--t-text-soft)]">{item.coat}</dd>
                  </div>
                  <div className="flex flex-col sm:flex-row sm:gap-4">
                    <dt className="font-mono text-xs text-[var(--t-muted)] sm:w-28 shrink-0">Mizaç</dt>
                    <dd className="text-[var(--t-text-soft)]">{item.temperament}</dd>
                  </div>
                  <div className="flex flex-col sm:flex-row sm:gap-4">
                    <dt className="font-mono text-xs text-[var(--t-muted)] sm:w-28 shrink-0">Silah</dt>
                    <dd className="text-[var(--t-text)]">{item.primaryWeapon}</dd>
                  </div>
                  <div className="flex flex-col sm:flex-row sm:gap-4">
                    <dt className="font-mono text-xs text-[var(--t-muted)] sm:w-28 shrink-0">Eşyalar</dt>
                    <dd className="text-[var(--t-text-soft)]">{item.signatureGear}</dd>
                  </div>
                </dl>

                <p className="pt-3 border-t border-[var(--t-border)] text-xs italic text-[var(--t-text-soft)]">
                  {item.note}
                </p>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'intel' && (
          <div className="mt-10 space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs font-mono text-[var(--t-muted)]">
              <span>
                Keşfedilen nokta: {scoutedLocationIds.length} / {INTEL_LOCATIONS.length}
              </span>
              <span>İşaretlediğin noktalar tarayıcında saklanır</span>
            </div>

            <div className="divide-y divide-[var(--t-border)] border-y border-[var(--t-border)]">
              {INTEL_LOCATIONS.map((loc) => {
                const isScouted = scoutedLocationIds.includes(loc.id);
                return (
                  <div
                    key={loc.id}
                    className="py-6 grid grid-cols-1 lg:grid-cols-[260px_1fr_auto] gap-5 items-start"
                  >
                    <div>
                      <p className="font-mono text-[11px] text-[var(--t-muted)]">
                        {loc.direction} · {loc.distanceLabel} · Tehlike: {loc.danger}
                      </p>
                      <h3 className="mt-1 font-display text-lg text-[var(--t-text)]">{loc.name}</h3>
                      <p className="mt-1 text-xs text-[var(--t-highlight)]">{loc.bestWindow}</p>
                    </div>

                    <div className="space-y-2">
                      <p className="text-sm leading-relaxed text-[var(--t-text-soft)]">{loc.summary}</p>
                      <p className="text-xs italic text-[var(--t-muted)]">
                        Hosea’nın notu: “{loc.hoseaNote}”
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => onToggleScouted(loc.id)}
                      className={`inline-flex items-center gap-1.5 px-4 py-2 font-mono text-xs border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        isScouted
                          ? 'bg-[var(--t-surface-hover)] border-[var(--t-highlight)] text-[var(--t-highlight)]'
                          : 'bg-[var(--t-bg)] border-[var(--t-border-strong)] text-[var(--t-text)] hover:border-[var(--t-muted)]'
                      }`}
                    >
                      {isScouted && <Check className="h-3.5 w-3.5" />}
                      {isScouted ? 'Keşfedildi' : 'İşaretle'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === 'code' && (
          <div className="mt-10 grid grid-cols-1 lg:grid-cols-[1.1fr_0.9fr] gap-12 items-start">
            <div className="divide-y divide-[var(--t-border)] border-y border-[var(--t-border)]">
              {CAMP_RULES.map((rule) => (
                <div key={rule.number} className="py-5 flex gap-5 items-start">
                  <span className="font-mono text-xs text-[var(--t-highlight)] pt-1 shrink-0 tabular-nums">
                    {rule.number}.
                  </span>
                  <div>
                    <h3 className="font-display text-lg text-[var(--t-text)]">{rule.title}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-[var(--t-text-soft)]">{rule.detail}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="border border-[var(--t-border)] bg-[var(--t-bg-alt)] p-6 space-y-5">
              <div className="border-b border-[var(--t-border)] pb-3">
                <p className="font-mono text-xs text-[var(--t-highlight)]">Mevcut Görev Özeti</p>
                <h3 className="mt-1 font-display text-xl text-[var(--t-text)]">
                  Dörtlü Çete İş Bölümü
                </h3>
              </div>

              <dl className="space-y-4">
                {GANG_MEMBERS.map((member) => {
                  const role = getRoleById(assignments[member.id].roleId);
                  return (
                    <div key={member.id} className="border-b border-[var(--t-border)] pb-3 last:border-b-0">
                      <dt className="flex items-baseline justify-between gap-2 text-sm">
                        <span className="font-medium text-[var(--t-text)]">
                          {member.name} ({member.age1882})
                        </span>
                        <span className="font-mono text-xs text-[var(--t-highlight)]">{role.title}</span>
                      </dt>
                      <dd className="mt-1 text-xs text-[var(--t-text-soft)]">
                        {assignments[member.id].customNote || role.campDuty}
                      </dd>
                    </div>
                  );
                })}
              </dl>
            </div>
          </div>
        )}

        {activeTab === 'gazette' && (
          <div className="mt-10 border border-[var(--t-border-strong)] bg-[var(--t-surface)] p-6 sm:p-10">
            <div className="border-b border-[var(--t-border-strong)] pb-6 text-center">
              <p className="font-mono text-xs tracking-[0.12em] text-[var(--t-text-soft)]">
                14 Ekim 1882 · Sayı 412 · 5 Sent
              </p>
              <h3 className="mt-2 font-display text-3xl sm:text-4xl font-semibold tracking-[0.04em] text-[var(--t-text)]">
                Blackwater Postası
              </h3>
              <p className="mt-1 text-xs italic text-[var(--t-muted)]">
                Büyük Ova ve Nehir Hattının Haftalık Haber Gazetesi
              </p>
            </div>

            <div className="mt-8 grid grid-cols-1 lg:grid-cols-3 gap-8 lg:divide-x lg:divide-[var(--t-border)]">
              {HERALD_ARTICLES.map((art, idx) => (
                <article
                  key={art.id}
                  className={idx > 0 ? 'lg:pl-8 border-t border-[var(--t-border)] pt-6 lg:border-t-0 lg:pt-0' : ''}
                >
                  <p className="font-mono text-[11px] text-[var(--t-highlight)]">{art.kicker}</p>
                  <h4 className="mt-2 font-display text-xl font-semibold leading-snug text-[var(--t-text)]">
                    {art.headline}
                  </h4>
                  <p className="mt-3 text-sm italic text-[var(--t-text-soft)]">{art.summary}</p>
                  <p className="mt-3 text-sm leading-[1.75] text-[var(--t-muted)]">{art.body}</p>
                </article>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
