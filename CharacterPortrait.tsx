// tslint:disable
/* eslint-disable */
import React from 'react';
import {
  CHARACTER_BY_ID,
  CharacterId,
  getCharacterSpecBySprite,
  NpcSpriteId,
} from './characterRoster';

export interface CharacterPortraitProps {
  spriteId: NpcSpriteId;
  characterId?: CharacterId;
  size?: number;
  offsetX?: number;
  className?: string;
}

/**
 * Unified modal portrait renderer used across ATS Resume Screening cards,
 * Interview Assessment Cards, IT ID Badges, PMS Report Cards, L&D Course
 * Assigner, Offboarding Clearance, Walk-In Complaints, and Manager Escalations.
 * Renders the exact character spritesheet frame (including Elena Cruz's
 * distinctive teal/berry palette + berry scarf & sleek glasses overlay) so
 * every modal portrait matches the character walking on the office floor 1:1.
 */
export default function CharacterPortrait({
  spriteId,
  characterId,
  size = 50,
  offsetX = 0,
  className = '',
}: CharacterPortraitProps) {
  const spec = characterId
    ? CHARACTER_BY_ID[characterId] ?? getCharacterSpecBySprite(spriteId)
    : getCharacterSpecBySprite(spriteId);

  return (
    <div
      className={`relative overflow-hidden rounded-full border-2 border-[#102a36] bg-gradient-to-b from-sky-100 to-teal-100 shrink-0 ${className}`}
      style={{width: size, height: size}}>
      <div
        className="w-full h-full"
        style={{
          backgroundImage: `url(assets/images/${spec.baseAssetPrefix}_idle.png)`,
          backgroundSize: '1600% 100%',
          backgroundPosition: '0% 18%',
          backgroundRepeat: 'no-repeat',
          transform: `translate(${offsetX}px, 4px) scale(1.38)`,
          transformOrigin: 'center top',
          filter: spec.tintFilter,
        }}
      />
      {spec.hasElenaAccent && (
        <svg
          viewBox="0 0 64 64"
          className="pointer-events-none absolute inset-0 w-full h-full"
          style={{transform: `translateX(${offsetX}px)`}}
          aria-hidden="true">
          {/* Sleek dark-rimmed glasses accent */}
          <circle
            cx="28"
            cy="25"
            r="4.2"
            fill="rgba(224,242,254,0.42)"
            stroke="#1e293b"
            strokeWidth="1.9"
          />
          <circle
            cx="39"
            cy="25"
            r="4.2"
            fill="rgba(224,242,254,0.42)"
            stroke="#1e293b"
            strokeWidth="1.9"
          />
          <line
            x1="32.2"
            y1="25"
            x2="34.8"
            y2="25"
            stroke="#1e293b"
            strokeWidth="1.8"
          />
          {/* Crisp berry-plum silk scarf accent */}
          <ellipse
            cx="33"
            cy="44"
            rx="12.5"
            ry="4.8"
            fill="#9d174d"
            stroke="#fbcfe8"
            strokeWidth="1.3"
          />
          <polygon points="36,46 43,59 32,57" fill="#be185d" />
        </svg>
      )}
    </div>
  );
}
