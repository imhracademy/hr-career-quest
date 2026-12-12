import React, {useState} from 'react';

const LOGO_CANDIDATE_PATHS = [
  './imhr-logo.png',
  './assets/images/imhr-logo.png',
  './assets/imhr-logo.png',
];

export interface ImhrLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
  variant?: 'light' | 'dark';
  className?: string;
}

/**
 * Displays the official IMHR Academy logo (`imhr-logo.png`),
 * automatically falling back to the IMHR Academy SVG badge if missing.
 */
export const ImhrLogo: React.FC<ImhrLogoProps> = ({
  size = 'md',
  showText = true,
  variant = 'light',
  className = '',
}) => {
  const [candidateIdx, setCandidateIdx] = useState(0);
  const [useFallbackSvg, setUseFallbackSvg] = useState(false);

  const dim = size === 'sm' ? 32 : size === 'lg' ? 52 : 40;

  const handleImgError = () => {
    if (candidateIdx + 1 < LOGO_CANDIDATE_PATHS.length) {
      setCandidateIdx((i) => i + 1);
    } else {
      setUseFallbackSvg(true);
    }
  };

  const titleColor = variant === 'dark' ? 'text-white' : 'text-[#14365d]';
  const accentColor = variant === 'dark' ? 'text-[#5eead4]' : 'text-[#0f766e]';
  const subColor = variant === 'dark' ? 'text-amber-200/90' : 'text-[#4c6270]';

  return (
    <div className={`inline-flex items-center gap-2 select-none ${className}`}>
      {!useFallbackSvg ? (
        <img
          src={LOGO_CANDIDATE_PATHS[candidateIdx]}
          alt="IMHR — Innovative Minds HR Academy"
          width={dim}
          height={dim}
          onError={handleImgError}
          className="object-contain rounded-lg shrink-0 shadow-sm border border-[#14365d]/20 bg-[#18315d]"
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
          <path
            d="M32 4L56 13V31C56 46.2 45.6 56.6 32 60C18.4 56.6 8 46.2 8 31V13L32 4Z"
            fill="#14365d"
            stroke="#fcd34d"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <path
            d="M32 10L50 17V30.5C50 42.4 42 50.6 32 53.6C22 50.6 14 42.4 14 30.5V17L32 10Z"
            fill="#14365d"
            stroke="#14b8a6"
            strokeWidth="2"
            strokeLinejoin="round"
          />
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
          <span
            className={`text-xs sm:text-sm font-black tracking-wider uppercase ${titleColor}`}>
            IMHR <span className={accentColor}>ACADEMY</span>
          </span>
          <span
            className={`text-[9px] font-bold tracking-wide uppercase mt-0.5 ${subColor}`}>
            Innovative Minds HR Academy
          </span>
        </div>
      )}
    </div>
  );
};

export default ImhrLogo;
