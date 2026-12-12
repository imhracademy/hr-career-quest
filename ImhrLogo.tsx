import React, {useState} from 'react';

const LOGO_CANDIDATE_PATHS = [
  './imhr-logo.png',
  './assets/imhr-logo.png',
  './assets/images/imhr-logo.png',
];

export interface ImhrLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
  className?: string;
}

/**
 * Displays the custom `imhr-logo.png` if placed in project root or `assets/`,
 * automatically falling back to the crisp IMHR Academy SVG badge.
 */
export const ImhrLogo: React.FC<ImhrLogoProps> = ({
  size = 'md',
  showText = true,
  className = '',
}) => {
  const [candidateIdx, setCandidateIdx] = useState(0);
  const [useFallbackSvg, setUseFallbackSvg] = useState(false);

  const dim = size === 'sm' ? 28 : size === 'lg' ? 48 : 36;

  const handleImgError = () => {
    if (candidateIdx + 1 < LOGO_CANDIDATE_PATHS.length) {
      setCandidateIdx((i) => i + 1);
    } else {
      setUseFallbackSvg(true);
    }
  };

  return (
    <div className={`inline-flex items-center gap-2 select-none ${className}`}>
      {!useFallbackSvg ? (
        <img
          src={LOGO_CANDIDATE_PATHS[candidateIdx]}
          alt="IMHR Academy"
          width={dim}
          height={dim}
          onError={handleImgError}
          className="object-contain rounded-lg shrink-0"
          style={{width: dim, height: dim}}
        />
      ) : (
        <svg
          width={dim}
          height={dim}
          viewBox="0 0 64 64"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-label="IMHR Academy Badge"
          className="shrink-0 drop-shadow-sm">
          {/* Outer Shield / Badge in Navy #14365d with Gold #fcd34d trim */}
          <path
            d="M32 4L56 13V31C56 46.2 45.6 56.6 32 60C18.4 56.6 8 46.2 8 31V13L32 4Z"
            fill="#14365d"
            stroke="#fcd34d"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          {/* Inner Teal #14b8a6 Accent Ring */}
          <path
            d="M32 10L50 17V30.5C50 42.4 42 50.6 32 53.6C22 50.6 14 42.4 14 30.5V17L32 10Z"
            fill="#14365d"
            stroke="#14b8a6"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          {/* Stylized People / Pillar Mark */}
          <circle cx="32" cy="23" r="4.5" fill="#fcd34d" />
          <path
            d="M22 41C22 35.5 26.5 31.5 32 31.5C37.5 31.5 42 35.5 42 41"
            stroke="#14b8a6"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <path
            d="M25 45H39"
            stroke="#fcd34d"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </svg>
      )}

      {showText && (
        <div className="flex flex-col leading-none text-left">
          <span className="text-[11px] sm:text-xs font-black tracking-wider uppercase text-[#14365d] dark:text-white">
            IMHR <span className="text-[#14b8a6]">ACADEMY</span>
          </span>
          <span className="text-[9px] font-bold tracking-widest uppercase text-[#4c6270]">
            HR Career Quest
          </span>
        </div>
      )}
    </div>
  );
};

export default ImhrLogo;
