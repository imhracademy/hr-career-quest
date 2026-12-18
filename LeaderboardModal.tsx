import {Award, Briefcase, Crown, RefreshCw, Trophy, X} from 'lucide-react';
import React, {useEffect, useState} from 'react';
import {THEME} from './constants';
import {getLevelConfig} from './hrContent';
import ImhrLogo from './ImhrLogo';
import {MenuOverlay} from './utils/helper';
import {LeaderboardEntry, LeaderboardResponse} from './utils/leaderboardService';

export interface LeaderboardModalProps {
  isOpen: boolean;
  loading: boolean;
  data: LeaderboardResponse | null;
  currentPlayerId: string;
  initialTab?: 'career' | 'role';
  onRefresh: () => void;
  onClose: () => void;
}

function getRankBadge(rank: number) {
  if (rank === 1) {
    return (
      <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-amber-400 text-slate-950 font-black text-xs shadow">
        #1
      </span>
    );
  }
  if (rank === 2) {
    return (
      <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-slate-300 text-slate-950 font-black text-xs shadow">
        #2
      </span>
    );
  }
  if (rank === 3) {
    return (
      <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-amber-700 text-white font-black text-xs shadow">
        #3
      </span>
    );
  }
  return (
    <span className="inline-flex items-center justify-center min-w-[28px] px-1 h-7 rounded-full bg-slate-800 text-teal-200 font-bold text-xs">
      #{rank}
    </span>
  );
}

function LeaderboardRow({
  entry,
  isCurrentUser,
  showDirectBadge,
}: {
  entry: LeaderboardEntry;
  isCurrentUser: boolean;
  showDirectBadge: boolean;
}) {
  const lvlCfg = getLevelConfig(entry.peakLevel);
  const startLvl = entry.startLevel ?? 1;
  return (
    <div
      className={`w-full grid grid-cols-[44px_minmax(0,1fr)_auto] items-center gap-2 px-2.5 py-2 rounded-xl border transition-colors ${
        isCurrentUser
          ? 'bg-emerald-950/90 border-amber-400 text-white shadow-md ring-1 ring-amber-300/60'
          : 'bg-[#102a36]/85 border-teal-800/50 text-slate-100'
      }`}>
      <div className="flex items-center justify-center">
        {getRankBadge(entry.rank)}
      </div>

      <div className="min-w-0 flex flex-col">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="font-extrabold text-xs sm:text-sm truncate">
            {entry.name}
          </span>
          {isCurrentUser && (
            <span className="px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 text-[9px] font-black uppercase shrink-0">
              YOU
            </span>
          )}
          {showDirectBadge && startLvl > 1 && (
            <span className="px-1.5 py-0.5 rounded bg-[#14365d] border border-teal-400/50 text-[#5eead4] text-[9px] font-black uppercase shrink-0">
              Direct • Lv.{startLvl}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1.5 text-[10px] text-teal-200/90 font-semibold truncate">
          <span>
            Lv.{entry.peakLevel} {lvlCfg.shortTitle}
          </span>
          <span>•</span>
          <span
            className={`px-1.5 py-0 rounded text-[9px] font-black uppercase ${
              entry.mode === 'hard'
                ? 'bg-rose-700 text-white'
                : 'bg-teal-800 text-teal-100'
            }`}>
            {entry.mode === 'hard' ? 'HARD ♥' : 'EASY'}
          </span>
          {showDirectBadge &&
            entry.cohortName &&
            entry.cohortName !== 'open' && (
              <>
                <span>•</span>
                <span className="text-amber-200 truncate">
                  {entry.cohortName}
                </span>
              </>
            )}
        </div>
      </div>

      <div
        className="text-right font-black text-sm sm:text-base text-amber-300 tabular-nums shrink-0"
        style={{fontFamily: THEME.displayFont}}>
        {entry.score.toLocaleString()}
      </div>
    </div>
  );
}

export default function LeaderboardModal({
  isOpen,
  loading,
  data,
  currentPlayerId,
  initialTab = 'career',
  onRefresh,
  onClose,
}: LeaderboardModalProps) {
  const [activeTab, setActiveTab] = useState<'career' | 'role'>(initialTab);
  const [selectedCohort, setSelectedCohort] = useState<string>('ALL');

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
    }
  }, [isOpen, initialTab]);

  if (!isOpen) return null;

  const activeBucket = activeTab === 'role' ? data?.role : data?.career;
  const rawTop10 = activeBucket?.top10 ?? [];
  const cohorts = data?.role?.cohorts ?? [];
  const top10 =
    activeTab === 'role' && selectedCohort !== 'ALL'
      ? rawTop10.filter((e) => e.cohortName === selectedCohort)
      : rawTop10;

  const currentUser = activeBucket?.currentUser ?? null;
  const matchesCurrentUser = (e: LeaderboardEntry) =>
    e.playerId === currentPlayerId ||
    e.playerId.startsWith(`${currentPlayerId}_role_`);
  const isUserInTop10 =
    currentUser !== null && top10.some((e) => matchesCurrentUser(e));

  return (
    <MenuOverlay
      tone="neutral"
      zIndex={55}
      backdropClassName="bg-[#06151c]/85 backdrop-blur-sm">
      <div className="w-[95vw] sm:w-full max-w-lg max-h-[90dvh] flex flex-col bg-[#0c212b] text-white border-2 border-amber-400/80 rounded-2xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 px-4 py-3 bg-[#14365d] border-b border-teal-500/40 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <ImhrLogo size="sm" showText={false} variant="dark" />
            <div className="min-w-0">
              <h2
                className="text-base sm:text-lg font-black text-amber-300 tracking-tight leading-tight flex items-center gap-1.5"
                style={{fontFamily: THEME.displayFont}}>
                <Trophy className="w-4 h-4 text-amber-300 shrink-0" />
                <span className="truncate">IMHR ACADEMY LEADERBOARD</span>
              </h2>
              <p className="text-[10.5px] text-teal-200 font-semibold">
                {data
                  ? `${(activeBucket?.totalPlayers ?? 0).toLocaleString()} Ranked Players • ${
                      data.source === 'remote' ? 'Global Live' : 'Local Preview'
                    }`
                  : 'Loading global rankings...'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              aria-label="Refresh Leaderboard"
              className="p-2 rounded-lg bg-[#0f2732] hover:bg-teal-900 text-teal-200 border border-teal-500/40 transition-colors disabled:opacity-50">
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Leaderboard"
              className="p-2 rounded-lg bg-rose-800/80 hover:bg-rose-700 text-white border border-rose-400/40 transition-colors">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Dual Tabs: Full Career (Lv.1+) vs Role & Batch Challenges */}
        <div className="px-3 pt-2.5 pb-1.5 bg-[#0f2732] border-b border-teal-800/60 flex flex-col gap-1.5 shrink-0">
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => setActiveTab('career')}
              className={`py-1.5 px-2.5 rounded-lg text-xs font-extrabold transition-colors flex items-center justify-center gap-1.5 border ${
                activeTab === 'career'
                  ? 'bg-[#14967f] border-amber-300 text-white shadow'
                  : 'bg-[#091920] border-teal-800/60 text-teal-200 hover:border-teal-500'
              }`}>
              <Trophy className="w-3.5 h-3.5 shrink-0" />
              <span>Full Career (Lv.1+)</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('role')}
              className={`py-1.5 px-2.5 rounded-lg text-xs font-extrabold transition-colors flex items-center justify-center gap-1.5 border ${
                activeTab === 'role'
                  ? 'bg-[#14365d] border-amber-300 text-amber-300 shadow'
                  : 'bg-[#091920] border-teal-800/60 text-teal-200 hover:border-teal-500'
              }`}>
              <Briefcase className="w-3.5 h-3.5 shrink-0" />
              <span>Role &amp; Batch Challenges</span>
            </button>
          </div>

          {activeTab === 'role' && cohorts.length > 0 && (
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="font-bold text-teal-200">Filter Cohort:</span>
              <select
                value={selectedCohort}
                onChange={(e) => setSelectedCohort(e.target.value)}
                className="px-2 py-1 rounded-md bg-[#091920] border border-teal-600/60 text-amber-200 font-bold text-[11px] focus:outline-none">
                <option value="ALL">All Cohorts</option>
                {cohorts.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-3 sm:p-4 flex flex-col gap-1.5">
          {loading && !data ? (
            <div className="py-10 text-center text-sm font-bold text-teal-200">
              Fetching IMHR Academy rankings...
            </div>
          ) : top10.length === 0 ? (
            <div className="py-10 text-center text-sm font-bold text-teal-200">
              {activeTab === 'role'
                ? 'No Role/Batch Challenge scores yet. Enter an access code to compete!'
                : 'No Full Career scores recorded yet. Complete a run to claim #1!'}
            </div>
          ) : (
            <>
              {top10.map((entry) => (
                <LeaderboardRow
                  key={entry.playerId}
                  entry={entry}
                  isCurrentUser={matchesCurrentUser(entry)}
                  showDirectBadge={activeTab === 'role'}
                />
              ))}

              {/* Outside Top 10 -> separator + sticky highlighted exact rank */}
              {currentUser && !isUserInTop10 && (
                <div className="sticky bottom-0 pt-1 bg-gradient-to-t from-[#0c212b] via-[#0c212b] to-transparent flex flex-col gap-1.5">
                  <div className="flex items-center justify-center gap-2 py-1 text-amber-300/90 text-xs font-black tracking-[0.35em]">
                    • • •
                  </div>
                  <div className="text-[10px] font-black uppercase tracking-wider text-amber-300 px-1 flex items-center gap-1">
                    <Award className="w-3.5 h-3.5" />
                    <span>Your Exact Global Rank (#{currentUser.rank})</span>
                  </div>
                  <LeaderboardRow
                    entry={currentUser}
                    isCurrentUser={true}
                    showDirectBadge={activeTab === 'role'}
                  />
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-2.5 bg-[#091920] border-t border-teal-800/60 flex items-center justify-between gap-2 shrink-0">
          <span className="text-[10.5px] text-teal-200/80 font-semibold flex items-center gap-1">
            <Crown className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            <span>Best career score saved per player</span>
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-[#14967f] hover:bg-[#0f7d6a] text-white font-extrabold text-xs shadow">
            Close
          </button>
        </div>
      </div>
    </MenuOverlay>
  );
}
