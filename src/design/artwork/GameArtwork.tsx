import { memo } from 'react';

export type DesignGameId =
  | 'sudoku'
  | 'tetris'
  | 'block-blast'
  | 'brick-breaker'
  | '2048'
  | 'minesweeper'
  | 'memory-match';

export const GameArtwork = memo(function GameArtwork({
  gameId,
}: {
  gameId: DesignGameId;
}) {
  if (gameId === 'sudoku') {
    return (
      <svg viewBox="0 0 120 72" className="h-16 w-28 opacity-90" aria-hidden="true">
        <rect
          x="24"
          y="4"
          width="64"
          height="64"
          rx="8"
          fill="currentColor"
          fillOpacity="0.1"
          stroke="currentColor"
          strokeOpacity="0.4"
          strokeWidth="2"
        />
        <line x1="45" y1="4" x2="45" y2="68" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1.5" />
        <line x1="67" y1="4" x2="67" y2="68" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1.5" />
        <line x1="24" y1="25" x2="88" y2="25" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1.5" />
        <line x1="24" y1="47" x2="88" y2="47" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1.5" />
        <text x="34" y="19" fontSize="11" fontWeight="bold" fill="currentColor" textAnchor="middle">9</text>
        <text x="56" y="40" fontSize="11" fontWeight="bold" fill="currentColor" textAnchor="middle">5</text>
        <text x="77" y="61" fontSize="11" fontWeight="bold" fill="currentColor" textAnchor="middle">2</text>
      </svg>
    );
  }
  if (gameId === 'tetris') {
    return (
      <svg viewBox="0 0 120 72" className="h-16 w-28 opacity-90" aria-hidden="true">
        <rect x="30" y="14" width="16" height="16" rx="3" fill="#22d3ee" />
        <rect x="48" y="14" width="16" height="16" rx="3" fill="#22d3ee" />
        <rect x="66" y="14" width="16" height="16" rx="3" fill="#22d3ee" />
        <rect x="48" y="32" width="16" height="16" rx="3" fill="#a855f7" />
        <rect x="30" y="50" width="16" height="16" rx="3" fill="#facc15" />
        <rect x="48" y="50" width="16" height="16" rx="3" fill="#facc15" />
        <rect x="66" y="50" width="16" height="16" rx="3" fill="#34d399" />
      </svg>
    );
  }
  if (gameId === 'block-blast') {
    return (
      <svg viewBox="0 0 120 72" className="h-16 w-28 opacity-90" aria-hidden="true">
        <rect x="26" y="10" width="18" height="18" rx="4" fill="#fb923c" />
        <rect x="48" y="10" width="18" height="18" rx="4" fill="#fb923c" />
        <rect x="70" y="10" width="18" height="18" rx="4" fill="#facc15" />
        <rect x="26" y="32" width="18" height="18" rx="4" fill="#38bdf8" />
        <rect x="48" y="32" width="18" height="18" rx="4" fill="#f43f5e" />
        <rect x="70" y="32" width="18" height="18" rx="4" fill="#fb923c" />
        <rect x="48" y="54" width="18" height="14" rx="4" fill="#34d399" />
      </svg>
    );
  }
  if (gameId === 'brick-breaker') {
    return (
      <svg viewBox="0 0 120 72" className="h-16 w-28 opacity-90" aria-hidden="true">
        <rect x="16" y="10" width="24" height="10" rx="3" fill="#f43f5e" />
        <rect x="44" y="10" width="24" height="10" rx="3" fill="#fb923c" />
        <rect x="72" y="10" width="24" height="10" rx="3" fill="#facc15" />
        <rect x="30" y="24" width="24" height="10" rx="3" fill="#34d399" />
        <rect x="58" y="24" width="24" height="10" rx="3" fill="#38bdf8" />
        <circle cx="62" cy="46" r="5" fill="#f8fafc" />
        <rect x="38" y="58" width="44" height="7" rx="3.5" fill="#22d3ee" />
      </svg>
    );
  }
  if (gameId === '2048') {
    return (
      <svg viewBox="0 0 120 72" className="h-16 w-28 opacity-95" aria-hidden="true">
        <rect x="24" y="6" width="32" height="28" rx="6" fill="#38bdf8" fillOpacity="0.85" />
        <rect x="60" y="6" width="36" height="28" rx="6" fill="#fb923c" />
        <rect x="24" y="38" width="32" height="28" rx="6" fill="#a855f7" />
        <rect x="60" y="38" width="36" height="28" rx="6" fill="#facc15" />
        <text x="40" y="24" fontSize="11" fontWeight="800" fill="#090e1c" textAnchor="middle">2</text>
        <text x="78" y="24" fontSize="11" fontWeight="800" fill="#090e1c" textAnchor="middle">8</text>
        <text x="40" y="56" fontSize="11" fontWeight="800" fill="#f8fafc" textAnchor="middle">64</text>
        <text x="78" y="56" fontSize="9.5" fontWeight="800" fill="#090e1c" textAnchor="middle">2048</text>
      </svg>
    );
  }
  if (gameId === 'minesweeper') {
    return (
      <svg viewBox="0 0 120 72" className="h-16 w-28 opacity-95" aria-hidden="true">
        <rect x="24" y="8" width="22" height="26" rx="4" fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeOpacity="0.35" />
        <rect x="49" y="8" width="22" height="26" rx="4" fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeOpacity="0.35" />
        <rect x="74" y="8" width="22" height="26" rx="4" fill="#fb7185" fillOpacity="0.24" stroke="#fb7185" />
        <rect x="24" y="38" width="22" height="26" rx="4" fill="currentColor" fillOpacity="0.1" stroke="currentColor" strokeOpacity="0.3" />
        <rect x="49" y="38" width="22" height="26" rx="4" fill="#34d399" fillOpacity="0.2" stroke="#34d399" />
        <rect x="74" y="38" width="22" height="26" rx="4" fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeOpacity="0.35" />
        <text x="35" y="25" fontSize="12" fontWeight="800" fill="#38bdf8" textAnchor="middle">1</text>
        <text x="60" y="25" fontSize="12" fontWeight="800" fill="#34d399" textAnchor="middle">2</text>
        <path d="M81 28 V14 L91 18 L81 22" fill="#fb7185" stroke="#fb7185" strokeWidth="1.5" />
        <circle cx="60" cy="51" r="6" fill="#fb7185" />
        <line x1="52" y1="51" x2="68" y2="51" stroke="#fb7185" strokeWidth="2" />
        <line x1="60" y1="43" x2="60" y2="59" stroke="#fb7185" strokeWidth="2" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 120 72" className="h-16 w-28 opacity-95" aria-hidden="true">
      <g transform="rotate(-8 44 36)">
        <rect x="24" y="10" width="36" height="50" rx="7" fill="#1e293b" stroke="#22d3ee" strokeWidth="2" />
        <polygon points="42,24 46,32 54,32 48,37 50,45 42,40 34,45 36,37 30,32 38,32" fill="#facc15" />
      </g>
      <g transform="rotate(8 76 36)">
        <rect x="58" y="10" width="36" height="50" rx="7" fill="#311b4d" stroke="#a855f7" strokeWidth="2" />
        <polygon points="76,22 86,35 76,48 66,35" fill="#2dd4bf" />
      </g>
    </svg>
  );
});
