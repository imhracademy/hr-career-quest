// tslint:disable
/* eslint-disable */
import {Sparkles, X} from 'lucide-react';
import React from 'react';
import {DepartmentId, ROOM_META, RoomId} from './buildingData';
import {THEME} from './constants';
import {RoomIncidentBadge} from './LiveIncidentsModal';
import {gameAudio, MenuOverlay} from './utils/helper';

export interface DeptHeadcountInfo {
  occupied: number;
  total: number;
}

export interface BuildingMapModalProps {
  currentRoom: RoomId;
  level: number;
  taskCountsByRoom: Record<RoomId, number>;
  nextStopRoom: RoomId | null;
  escortingName: string | null;
  deptHeadcounts: Record<DepartmentId, DeptHeadcountInfo>;
  globalHeadcount: DeptHeadcountInfo;
  incidentAlertsByRoom?: Partial<Record<RoomId, RoomIncidentBadge[]>>;
  onSelectRoom: (room: RoomId) => void;
  onClose: () => void;
}

function formatMapTimer(sec: number): string {
  const c = Math.max(0, Math.ceil(sec));
  const m = Math.floor(c / 60);
  const s = c % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

const ROOM_BADGE_ICON: Record<RoomId, string> = {
  boardroom: '👑',
  hr: '💼',
  reception: '🏛️',
  it: '💻',
  finance: '📊',
  sales: '📈',
};

function isDepartmentId(room: RoomId): room is DepartmentId {
  return room === 'hr' || room === 'it' || room === 'finance' || room === 'sales';
}

export default function BuildingMapModal({
  currentRoom,
  level,
  taskCountsByRoom,
  nextStopRoom,
  escortingName,
  deptHeadcounts,
  globalHeadcount,
  incidentAlertsByRoom,
  onSelectRoom,
  onClose,
}: BuildingMapModalProps) {
  const hrSubtitle =
    level >= 9
      ? 'Luxury Corner CHRO Suite'
      : level >= 6
        ? 'Glass Manager Cabin Wing'
        : level >= 3
          ? 'Senior Desk Pod'
          : 'Open Cubicle Floor';

  const renderRoomCard = (roomId: RoomId, wide = false) => {
    const meta = ROOM_META[roomId];
    const isCurrent = currentRoom === roomId;
    const taskCount = taskCountsByRoom[roomId] ?? 0;
    const isNextStop = nextStopRoom === roomId;
    const hc = isDepartmentId(roomId) ? deptHeadcounts[roomId] : null;
    const vacantCount = hc ? Math.max(0, hc.total - hc.occupied) : 0;
    const roomIncidents = incidentAlertsByRoom?.[roomId] ?? [];
    const hasIncident = roomIncidents.length > 0;

    return (
      <button
        key={roomId}
        type="button"
        onClick={() => {
          gameAudio.playConfirmSelect();
          onSelectRoom(roomId);
        }}
        className={`relative text-left rounded-xl border-2 p-2.5 sm:p-3 transition-all flex flex-col gap-1 min-h-[78px] ${
          wide ? 'col-span-full' : ''
        } ${
          hasIncident
            ? 'bg-rose-950/90 border-rose-400 hover:bg-rose-900/85 shadow-[0_0_16px_rgba(244,63,94,0.45)] ring-2 ring-amber-400/70'
            : isCurrent
              ? 'bg-emerald-950/90 border-emerald-400 shadow-lg ring-2 ring-emerald-400/40'
              : isNextStop
                ? 'bg-amber-950/80 border-amber-400 hover:bg-amber-900/80 shadow-md'
                : taskCount > 0
                  ? 'bg-[#163847] border-amber-400/80 hover:border-amber-300 hover:bg-[#1c4658]'
                  : 'bg-[#112d3a] border-teal-700/70 hover:border-teal-400 hover:bg-[#173b4b]'
        }`}>
        <div className="flex items-start justify-between gap-1.5 w-full">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="text-base sm:text-lg leading-none shrink-0">
              {ROOM_BADGE_ICON[roomId]}
            </span>
            <div className="min-w-0">
              <div
                className="text-xs sm:text-sm font-extrabold text-white leading-tight truncate"
                style={{fontFamily: THEME.displayFont}}>
                {meta.name}
              </div>
              <div className="text-[10px] font-semibold text-teal-200/80 truncate">
                {roomId === 'hr' ? `HR Wing • ${hrSubtitle}` : meta.floorLabel}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {isNextStop && (
              <span className="px-1.5 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[9px] sm:text-[10px] font-black uppercase tracking-wide animate-pulse">
                NEXT
              </span>
            )}
            {taskCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black shadow flex items-center gap-0.5">
                <span>!</span>
                <span>{taskCount}</span>
              </span>
            )}
            {isCurrent && (
              <span className="px-1.5 py-0.5 rounded-full bg-emerald-400 text-slate-950 text-[9px] sm:text-[10px] font-black uppercase tracking-wide">
                YOU
              </span>
            )}
          </div>
        </div>

        {hasIncident && (
          <div className="flex flex-wrap gap-1 mt-0.5">
            {roomIncidents.map((inc, idx) => (
              <span
                key={`${inc.type}_${idx}`}
                className={`px-2 py-0.5 rounded-full text-[9.5px] font-black uppercase tracking-wide animate-pulse shadow ${
                  inc.type === 'facility'
                    ? 'bg-rose-500 text-white border border-rose-200'
                    : inc.type === 'manager'
                      ? 'bg-amber-400 text-slate-950 border border-amber-100'
                      : 'bg-fuchsia-500 text-white border border-fuchsia-200'
                }`}>
                {inc.type === 'facility'
                  ? '⚠️'
                  : inc.type === 'manager'
                    ? '👔'
                    : '🗣️'}{' '}
                {inc.label} • {formatMapTimer(inc.timeLeft)}
              </span>
            ))}
          </div>
        )}

        <p className="text-[10.5px] sm:text-[11px] text-slate-300 leading-snug line-clamp-2">
          {meta.description}
        </p>

        <div className="mt-auto pt-1 flex items-center justify-between text-[10px] font-bold gap-2">
          {hc ? (
            <span className="text-emerald-300 truncate">
              Seats: {hc.occupied}/{hc.total}{' '}
              <span className="text-amber-300">({vacantCount} VACANT)</span>
            </span>
          ) : (
            <span className="text-teal-300/90 truncate">{meta.dressCode}</span>
          )}
          <span className="text-amber-300 shrink-0">
            {isCurrent ? 'Here' : 'Go →'}
          </span>
        </div>
      </button>
    );
  };

  return (
    <MenuOverlay
      tone="neutral"
      zIndex={44}
      layout="fill"
      backdropClassName="bg-[#06141a]/88 backdrop-blur-sm">
      <div className="min-h-full w-full flex flex-col items-center p-2 sm:p-4">
        <div className="m-auto w-[95vw] sm:w-full max-w-2xl max-h-[90dvh] overflow-y-auto overscroll-contain flex flex-col bg-[#0c212b] text-white border-2 border-teal-400/70 rounded-2xl p-3.5 sm:p-4 [@media(max-height:450px)]:p-2.5 gap-2.5 [@media(max-height:450px)]:gap-1.5 shadow-2xl">
          <div className="flex items-start justify-between gap-2 border-b border-teal-700/60 pb-2">
            <div className="flex flex-col">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black uppercase tracking-wider">
                  HQ Blueprint • 6 Zones
                </span>
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400 text-emerald-200 text-[10px] font-extrabold">
                  Company Headcount: {globalHeadcount.occupied}/
                  {globalHeadcount.total}
                </span>
              </div>
              <h2
                className="text-lg sm:text-xl font-extrabold text-white mt-0.5 leading-tight"
                style={{fontFamily: THEME.displayFont}}>
                Corporate Building Map
              </h2>
            </div>
            <button
              type="button"
              onClick={() => {
                gameAudio.playCrispClick();
                onClose();
              }}
              aria-label="Close Building Map"
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-600 shrink-0 min-w-[42px] min-h-[42px] flex items-center justify-center">
              <X className="w-4 h-4" />
            </button>
          </div>

          {escortingName && (
            <div className="px-3 py-1.5 rounded-xl bg-emerald-950/90 border border-emerald-400 text-emerald-100 text-xs font-bold flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-emerald-300 shrink-0" />
              <span>
                Escorting <strong>{escortingName}</strong> — Fast-traveling will
                bring them right behind you!
              </span>
            </div>
          )}

          <div className="flex flex-col gap-2">
            <div className="grid grid-cols-1 gap-2">
              {renderRoomCard('boardroom', true)}
            </div>
            <div className="flex items-center justify-center gap-3 text-[10px] font-extrabold uppercase tracking-widest text-teal-400/80 -my-1">
              <span>↕ Executive Elevator Corridor ↕</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {renderRoomCard('hr')}
              {renderRoomCard('reception')}
              {renderRoomCard('it')}
            </div>
            <div className="flex items-center justify-center gap-3 text-[10px] font-extrabold uppercase tracking-widest text-teal-400/80 -my-1">
              <span>↕ South Department Corridors ↕</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {renderRoomCard('finance')}
              {renderRoomCard('sales')}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-teal-800/70 text-[11px]">
            <div className="flex flex-wrap items-center gap-3 text-slate-300">
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 inline-block" />
                You Are Here
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400 inline-block" />
                Next Pipeline Step / Active Task
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse inline-block" />
                Live Alert / Escalation
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                gameAudio.playCrispClick();
                onClose();
              }}
              className="min-h-[42px] px-4 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 font-extrabold text-xs border border-slate-600">
              Close Map (M)
            </button>
          </div>
        </div>
      </div>
    </MenuOverlay>
  );
}
