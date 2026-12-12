// tslint:disable
/* eslint-disable */
import {Clock, RotateCw} from 'lucide-react';
import React from 'react';
import {THEME} from './constants';
import {gameAudio} from './utils/helper';

export function formatPopupTimeMMSS(sec: number): string {
  const clamped = Math.max(0, Math.ceil(sec));
  const mins = Math.floor(clamped / 60);
  const rem = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export interface PopupTimerPillProps {
  timeLeft: number;
  maxTime: number;
}

/**
 * Reusable top-right digital countdown pill (`TIME 00:XX`) + smooth draining progress bar.
 * Compact & responsive on 360px portrait and 800x360 landscape screens.
 * Escalates to bright amber < 15s and pulsing red < 8s.
 */
export function PopupTimerPill({timeLeft, maxTime}: PopupTimerPillProps) {
  const safeMax = Math.max(1, maxTime);
  const ratioPct = Math.max(0, Math.min(100, (timeLeft / safeMax) * 100));
  const isCrit = timeLeft < 8;
  const isWarn = !isCrit && timeLeft < 15;

  return (
    <div
      className={`flex flex-col min-w-[104px] sm:min-w-[138px] rounded-xl overflow-hidden border-2 transition-colors shrink-0 ${
        isCrit
          ? 'bg-rose-600 border-rose-900 text-white animate-pulse shadow-md'
          : isWarn
            ? 'bg-amber-400 border-amber-700 text-slate-950 shadow-sm'
            : 'bg-[#102a36] border-teal-400 text-emerald-200'
      }`}>
      <div className="flex items-center justify-between gap-1.5 px-2 sm:px-2.5 py-0.5 sm:py-1">
        <span className="flex items-center gap-1 text-[9.5px] sm:text-[10px] font-black uppercase tracking-wider whitespace-nowrap">
          <Clock className="w-3 h-3 shrink-0" />
          <span>TIME</span>
        </span>
        <span
          className="font-mono font-black tabular-nums text-[11px] sm:text-sm whitespace-nowrap"
          style={{fontFamily: THEME.displayFont}}>
          {formatPopupTimeMMSS(timeLeft)}
        </span>
      </div>
      <div className="w-full h-1.5 bg-black/25">
        <div
          className={`h-full transition-[width] duration-100 ease-linear ${
            isCrit
              ? 'bg-white'
              : isWarn
                ? 'bg-slate-900'
                : 'bg-emerald-400'
          }`}
          style={{width: `${ratioPct}%`}}
        />
      </div>
    </div>
  );
}

/**
 * Prominent Hard Mode red badge rendered inside popup mini-games on any 1st-try mistake or timeout.
 */
export function HardModeMistakeBadge() {
  return (
    <div
      role="status"
      className="w-full px-2.5 py-1.5 rounded-xl bg-rose-600 border-2 border-amber-300 text-white text-[10.5px] sm:text-xs font-black uppercase tracking-wide text-center shadow-md whitespace-normal break-words leading-snug"
      style={{fontFamily: THEME.displayFont}}>
      ⚠ MISTAKE MADE • 0 REWARD (CLEAR ONLY)
    </div>
  );
}

export interface HardModeTimeoutBannerProps {
  onRetry: () => void;
}

/**
 * Bold Hard Mode red timeout banner displayed inline inside popup mini-game modals when TIME hits 00:00.
 * Allows player to finish immediately OR click Continue / Retry (resets timer cleanly, keeps 0 Reward locked).
 */
export function HardModeTimeoutBanner({onRetry}: HardModeTimeoutBannerProps) {
  return (
    <div
      role="alert"
      className="w-full p-2.5 sm:p-3 rounded-xl bg-rose-700 border-2 border-amber-300 text-white shadow-lg flex flex-col gap-2">
      <div
        className="text-[11px] sm:text-xs font-black tracking-wide text-center leading-snug whitespace-normal break-words"
        style={{fontFamily: THEME.displayFont}}>
        ⏰ TIME UP! -10% Budget, -10% Happy, -10% Trust • Now 0 Reward (Clear
        Only)
      </div>
      <div className="flex flex-wrap items-center justify-center gap-2">
        <span className="text-[10px] sm:text-[11px] font-bold text-rose-100 text-center">
          Finish right now below OR reset the timer:
        </span>
        <button
          type="button"
          onClick={() => {
            gameAudio.playConfirmSelect();
            onRetry();
          }}
          className="min-h-[40px] px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-[11px] sm:text-xs shadow border border-slate-900 flex items-center justify-center gap-1.5 transition-colors">
          <RotateCw className="w-3.5 h-3.5 shrink-0" />
          <span>Continue / Retry (0 Reward — Clear Only)</span>
        </button>
      </div>
    </div>
  );
}
