// tslint:disable
/* eslint-disable */
import {Shield, Sparkles, Star} from 'lucide-react';
import React, {useEffect, useState} from 'react';
import {THEME} from './constants';
import {AppraisalPackage} from './hrContent';
import ImhrLogo from './ImhrLogo';
import {gameAudio, MenuOverlay} from './utils/helper';

export interface AppraisalLetterModalProps {
  appraisal: AppraisalPackage;
  playerName?: string;
  currentScore?: number;
  onAccept: () => void;
}

export default function AppraisalLetterModal({
  appraisal,
  playerName,
  currentScore,
  onAccept,
}: AppraisalLetterModalProps) {
  const [stampLanded, setStampLanded] = useState(false);
  const [signing, setSigning] = useState(false);

  useEffect(() => {
    const t = window.setTimeout(() => {
      setStampLanded(true);
      gameAudio.playFootstepStone();
    }, 180);
    return () => window.clearTimeout(t);
  }, []);

  const ratingStyle =
    appraisal.rating === 'Star Performer'
      ? 'bg-amber-400 text-slate-950 border-amber-600'
      : appraisal.rating === 'Exceeds Expectations'
        ? 'bg-emerald-600 text-white border-emerald-800'
        : 'bg-sky-700 text-white border-sky-900';

  const handleSignClick = () => {
    if (signing) return;
    setSigning(true);
    gameAudio.playMeleePunch();
    gameAudio.playShieldBlock();
    gameAudio.playLevelUpStinger();
    gameAudio.playVictoryFanfare();
    window.setTimeout(() => {
      onAccept();
    }, 320);
  };

  return (
    <MenuOverlay
      tone="victory"
      zIndex={46}
      layout="fill"
      backdropClassName="bg-[#061c18]/85 backdrop-blur-sm">
      <div className="min-h-full w-full flex flex-col items-center p-2 sm:p-4">
        <div className="m-auto w-[95vw] sm:w-full max-w-lg max-h-[90dvh] overflow-y-auto overscroll-contain flex flex-col bg-[#fdfaf2] text-[#12222c] border-4 border-[#14967f] rounded-2xl p-3.5 sm:p-5 [@media(max-height:450px)]:p-2.5 gap-2.5 [@media(max-height:450px)]:gap-1.5 shadow-2xl relative">
          {/* Corporate Letterhead Top Bar */}
          <div className="relative flex flex-col gap-1 border-b-2 border-[#d8cbb0] pb-2.5 [@media(max-height:450px)]:pb-1.5">
            <div className="flex items-center justify-between gap-2 text-[10px] font-extrabold uppercase tracking-wider text-[#4c6270]">
              <span className="flex items-center gap-1.5">
                <ImhrLogo size="sm" showText={false} />
                <span>IMHR ACADEMY • PEOPLE &amp; REWARDS DIVISION</span>
              </span>
              <span className="font-mono text-[9.5px] text-[#102a36] bg-[#ede4d1] px-2 py-0.5 rounded">
                REF: {appraisal.docRef}
              </span>
            </div>

            <div className="flex items-center justify-between gap-2 mt-0.5">
              <div className="min-w-0">
                <h2
                  className="text-lg sm:text-2xl [@media(max-height:450px)]:text-base font-black tracking-tight text-[#102a36] leading-tight"
                  style={{fontFamily: THEME.displayFont}}>
                  OFFICIAL PROMOTION &amp; APPRAISAL LETTER
                </h2>
                <p className="text-[11px] text-[#4c6270] font-semibold mt-0.5 [@media(max-height:450px)]:hidden">
                  {playerName ? (
                    <span className="font-extrabold text-[#14365d]">
                      Issued to: {playerName} •{' '}
                    </span>
                  ) : null}
                  {appraisal.isFinalChroBonus
                    ? 'Board-Approved CHRO Executive Compensation & Final Seal'
                    : `Handover verified • ${appraisal.replacementName || 'Your Successor'} seated at your desk`}
                </p>
              </div>

              {/* Crisp Tilted Emerald Rubber Stamp Animation */}
              <div
                className={`shrink-0 px-2.5 py-1 rounded-md border-[3px] border-emerald-700 text-emerald-800 bg-emerald-50/90 font-black text-[10px] sm:text-xs uppercase tracking-widest text-center leading-tight shadow-sm transition-all duration-300 ${
                  stampLanded
                    ? 'scale-100 opacity-95 -rotate-12'
                    : 'scale-150 opacity-0 -rotate-[24deg]'
                }`}
                style={{fontFamily: THEME.displayFont}}>
                <div>PROMOTION</div>
                <div>APPROVED</div>
              </div>
            </div>
          </div>

          {/* Designation Change Banner */}
          <div className="w-full rounded-xl bg-[#102a36] text-white px-3 py-2 [@media(max-height:450px)]:py-1.5 flex flex-wrap items-center justify-between gap-1.5 shadow-inner border border-teal-600/60">
            <div className="flex items-center gap-1.5 flex-wrap text-xs sm:text-sm font-extrabold">
              <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-200 border border-slate-600">
                Lv.{appraisal.fromLevel} {appraisal.fromRankTitle}
              </span>
              <span className="text-amber-300 font-black text-base">→</span>
              <span className="px-2 py-0.5 rounded bg-amber-400 text-slate-950 font-black">
                {appraisal.isFinalChroBonus
                  ? appraisal.toRankTitle
                  : `Lv.${appraisal.toLevel} ${appraisal.toRankTitle}`}
              </span>
            </div>
            <span className="text-[10.5px] font-bold text-teal-200 tabular-nums">
              +{appraisal.bonusPoints.toLocaleString()} pts
              {typeof currentScore === 'number'
                ? ` • Total: ${(currentScore + appraisal.bonusPoints).toLocaleString()}`
                : ''}
            </span>
          </div>

          {/* On-Time Performance Review Row / Banner */}
          <div
            className={`w-full rounded-xl px-3 py-2 [@media(max-height:450px)]:py-1.5 border-2 flex flex-col gap-1 ${
              appraisal.tasksOverdue === 0
                ? 'bg-emerald-50 border-emerald-500 text-emerald-950'
                : appraisal.tasksOverdue === 1
                  ? 'bg-amber-50 border-amber-500 text-amber-950'
                  : 'bg-rose-50 border-rose-500 text-rose-950'
            }`}>
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[10px] font-black uppercase tracking-wider opacity-80">
                  On-Time Performance:
                </span>
                <span
                  className="text-xs sm:text-sm font-black"
                  style={{fontFamily: THEME.displayFont}}>
                  {appraisal.tasksOnTime}/{appraisal.totalLevelTasks} Tasks
                  On-Time • {appraisal.tasksOverdue} Overdue
                </span>
              </div>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-black shrink-0 ${
                  appraisal.tasksOverdue === 0
                    ? 'bg-emerald-600 text-white'
                    : appraisal.tasksOverdue === 1
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-rose-600 text-white'
                }`}>
                {appraisal.tasksOverdue === 0
                  ? '✓ 100% On-Time'
                  : appraisal.tasksOverdue === 1
                    ? '⚠ 1 Overdue'
                    : `⚠ ${appraisal.tasksOverdue} Overdue`}
              </span>
            </div>

            {appraisal.starPerformerCapped && (
              <div className="text-[10.5px] font-extrabold text-rose-800 bg-rose-100/90 border border-rose-300 rounded-lg px-2 py-1 leading-snug">
                ⚠ HR Review Note: Star Performer tier capped due to 2+ Overdue
                tasks (capped to Exceeds Expectations +18%, 0 Spot Bonus).
              </div>
            )}
            {!appraisal.challengeClearedOnFirstAttempt && (
              <div className="text-[10.5px] font-bold text-slate-700 bg-slate-200/80 border border-slate-300 rounded-lg px-2 py-0.5 leading-snug">
                Challenge Bonus: +0% (Cleared Overdue / Not On-Time)
              </div>
            )}
          </div>

          {/* Salary & Performance Summary Grid */}
          <div className="w-full grid grid-cols-2 gap-2 [@media(max-height:450px)]:gap-1.5">
            {/* Previous CTC */}
            <div className="p-2.5 [@media(max-height:450px)]:p-1.5 rounded-xl bg-white border border-[#ddd1b8] flex flex-col justify-between">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#4c6270]">
                Previous Annual CTC
              </span>
              <span
                className="text-base sm:text-lg font-extrabold text-slate-700 tabular-nums"
                style={{fontFamily: THEME.displayFont}}>
                {appraisal.prevCtc.toFixed(1)} LPA
              </span>
            </div>

            {/* New Annual CTC (Highlighted!) */}
            <div className="p-2.5 [@media(max-height:450px)]:p-1.5 rounded-xl bg-gradient-to-br from-emerald-50 to-teal-100 border-2 border-emerald-500 flex flex-col justify-between shadow-sm">
              <span className="text-[10px] font-black uppercase tracking-wider text-emerald-900">
                New Annual CTC
              </span>
              <span
                className="text-lg sm:text-2xl [@media(max-height:450px)]:text-base font-black text-emerald-800 tabular-nums leading-tight"
                style={{fontFamily: THEME.displayFont}}>
                {appraisal.newCtc.toFixed(1)} LPA
              </span>
            </div>

            {/* Performance Rating Badge */}
            <div className="p-2.5 [@media(max-height:450px)]:p-1.5 rounded-xl bg-white border border-[#ddd1b8] flex flex-col gap-1">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#4c6270]">
                Performance Rating ({appraisal.avgKpi}% Avg KPI)
              </span>
              <span
                className={`self-start px-2 py-0.5 rounded-full border text-[11px] font-black flex items-center gap-1 ${ratingStyle}`}>
                <Star className="w-3 h-3 fill-current shrink-0" />
                <span>{appraisal.rating}</span>
              </span>
              {appraisal.starPerformerCapped && (
                <span className="text-[9.5px] font-bold text-rose-700 leading-tight">
                  Capped below Star Performer (2+ Overdue)
                </span>
              )}
            </div>

            {/* Itemized Salary Hike % */}
            <div className="p-2.5 [@media(max-height:450px)]:p-1.5 rounded-xl bg-white border border-[#ddd1b8] flex flex-col gap-0.5">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#4c6270]">
                Appraisal Hike Breakdown
              </span>
              <div className="flex flex-wrap items-center gap-1 text-xs font-extrabold text-[#102a36]">
                <span className="text-emerald-700 font-black">
                  +{appraisal.baseHikePct}% Base
                </span>
                {appraisal.challengeBonusPct > 0 ? (
                  <span className="px-1.5 py-0.5 rounded bg-amber-100 border border-amber-400 text-amber-950 text-[10px] font-black">
                    +{appraisal.challengeBonusPct}% Challenge
                  </span>
                ) : (
                  <span className="px-1.5 py-0.5 rounded bg-slate-200 border border-slate-300 text-slate-600 text-[9.5px] font-bold">
                    +0% Challenge (Overdue / Not On-Time)
                  </span>
                )}
                {appraisal.spotBonusLpa > 0 && (
                  <span className="px-1.5 py-0.5 rounded bg-emerald-100 border border-emerald-400 text-emerald-950 text-[10px] font-black">
                    +{appraisal.spotBonusLpa.toFixed(1)} LPA Spot
                  </span>
                )}
              </div>
              <span className="text-[10px] font-bold text-[#14967f]">
                Total Hike: +{appraisal.totalHikePct}%
                {appraisal.spotBonusLpa > 0
                  ? ` + ${appraisal.spotBonusLpa.toFixed(1)} LPA`
                  : ''}
              </span>
            </div>
          </div>

          {/* New Reimbursements & Perks Unlocked */}
          <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-2 [@media(max-height:450px)]:gap-1.5">
            <div className="p-2.5 [@media(max-height:450px)]:p-1.5 rounded-xl bg-sky-50 border-2 border-sky-300 flex flex-col gap-0.5">
              <span className="text-[10px] font-black uppercase tracking-wider text-sky-900">
                New Reimbursement Unlocked
              </span>
              <span className="text-xs sm:text-sm font-extrabold text-[#102a36] leading-snug">
                ✓ {appraisal.reimbursementUnlocked}
              </span>
            </div>

            <div className="p-2.5 [@media(max-height:450px)]:p-1.5 rounded-xl bg-amber-50 border-2 border-amber-400 flex flex-col gap-0.5">
              <span className="text-[10px] font-black uppercase tracking-wider text-amber-900">
                New Career Perk Unlocked
              </span>
              <span className="text-xs sm:text-sm font-extrabold text-[#102a36] leading-snug">
                ★ {appraisal.perkUnlocked}
              </span>
            </div>
          </div>

          {/* Radiant Golden-Emerald +1 Bonus Life Banner (Hard Mode 100% Perfection!) */}
          {appraisal.bonusLifeEarned && (
            <div className="w-full px-3 py-2 rounded-xl bg-gradient-to-r from-emerald-600 via-teal-600 to-amber-500 border-2 border-amber-300 text-white shadow-lg flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-col min-w-0">
                <span
                  className="text-sm sm:text-base font-black tracking-wide text-amber-100 drop-shadow-sm"
                  style={{fontFamily: THEME.displayFont}}>
                  ♥ +1 BONUS LIFE EARNED!
                </span>
                <span className="text-[10.5px] font-bold text-emerald-50 leading-snug">
                  100% On-Time Perfection — Zero Overdue Tasks &amp; Elite KPI
                  Mastery!
                </span>
              </div>
              <div className="px-2.5 py-1 rounded-lg bg-slate-950/65 border border-amber-300/80 text-xs font-black text-rose-300 whitespace-nowrap shrink-0">
                {Array.from({
                  length: Math.max(1, appraisal.newLivesCount ?? 4),
                })
                  .map(() => '♥')
                  .join(' ')}{' '}
                <span className="text-amber-200">
                  ({appraisal.newLivesCount ?? 4}/5)
                </span>
              </div>
            </div>
          )}

          {/* Wardrobe / Workspace Upgrade Callout (when applicable) */}
          {appraisal.wardrobeUpgradedTo && (
            <div className="w-full px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-100 via-yellow-100 to-amber-100 border-2 border-amber-400 text-xs font-extrabold text-[#102a36] flex items-center justify-center gap-1.5">
              <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                Wardrobe Tier Unlock: {appraisal.wardrobeUpgradedTo}
              </span>
            </div>
          )}

          {/* Sign & Accept Deferred Level-Up Trigger CTA */}
          <button
            type="button"
            autoFocus
            disabled={signing}
            onClick={handleSignClick}
            className={`w-full min-h-[50px] px-4 py-2.5 rounded-xl font-black text-sm sm:text-base tracking-wide shadow-xl border-2 transition-all flex items-center justify-center gap-2 ${
              signing
                ? 'bg-emerald-700 border-emerald-950 text-white scale-[0.98]'
                : 'bg-[#14967f] hover:bg-[#0f7d6a] border-[#0a4a3f] text-white'
            }`}
            style={{fontFamily: THEME.displayFont}}>
            <Sparkles className="w-5 h-5 text-amber-300 shrink-0" />
            <span>
              {signing
                ? '✓ SIGNED & ACCEPTED!'
                : appraisal.isFinalChroBonus
                  ? 'Sign & Accept CHRO Executive Package →'
                  : 'Sign & Accept Appraisal Letter'}
            </span>
          </button>
        </div>
      </div>
    </MenuOverlay>
  );
}
