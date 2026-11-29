import { memo } from 'react';

export const BrandMark = memo(function BrandMark({
  className = 'h-5 w-5 fill-current',
}: {
  className?: string;
}) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <rect x="3" y="3" width="8" height="8" rx="2" />
      <rect x="13" y="3" width="8" height="8" rx="2" opacity="0.7" />
      <rect x="3" y="13" width="8" height="8" rx="2" opacity="0.7" />
      <path d="M13 15a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2v-4z" />
    </svg>
  );
});
