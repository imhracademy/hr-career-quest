import {Award, Crown, RefreshCw, Trophy, X} from 'lucide-react';
import React from 'react';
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
}: {
  entry: LeaderboardEntry;
  isCurrentUser: boolean;
}) {
  const lvlCfg = getLevelConfig(entry.peakLevel);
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
  onRefresh,
  onClose,
}: LeaderboardModalProps) {
  if (!isOpen) return null;

  const top10 = data?.top10 ?? [];
  const currentUser = data?.currentUser ?? null;
  const isUserInTop10 =
    currentUser !== null && top10.some((e) => e.playerId === currentUser.playerId);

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
                  ? `${data.totalPlayers.toLocaleString()} Ranked HR Leaders • ${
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

        {/* Body */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-3 sm:p-4 flex flex-col gap-1.5">
          {loading && !data ? (
            <div className="py-10 text-center text-sm font-bold text-teal-200">
              Fetching IMHR Academy rankings...
            </div>
          ) : top10.length === 0 ? (
            <div className="py-10 text-center text-sm font-bold text-teal-200">
              No scores recorded yet. Complete a run to claim #1!
            </div>
          ) : (
            <>
              {top10.map((entry) => (
                <LeaderboardRow
                  key={entry.playerId}
                  entry={entry}
                  isCurrentUser={entry.playerId === currentPlayerId}
                />
              ))}

              {/* Crucial Rule: Outside Top 10 -> show separator + highlighted sticky/bottom row with exact rank */}
              {currentUser && !isUserInTop10 && (
                <div className="sticky bottom-0 pt-1 bg-gradient-to-t from-[#0c212b] via-[#0c212b] to-transparent flex flex-col gap-1.5">
                  <div className="flex items-center justify-center gap-2 py-1 text-amber-300/90 text-xs font-black tracking-[0.35em]">
                    • • •
                  </div>
                  <div className="text-[10px] font-black uppercase tracking-wider text-amber-300 px-1 flex items-center gap-1">
                    <Award className="w-3.5 h-3.5" />
                    <span>Your Exact Global Rank (#{currentUser.rank})</span>
                  </div>
                  <LeaderboardRow entry={currentUser} isCurrentUser={true} />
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
