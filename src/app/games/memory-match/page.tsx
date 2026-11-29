import type { Metadata } from 'next';
import dynamic from 'next/dynamic';
import { GameSkeleton } from '@/design/game-ui/GameSkeleton';

export const metadata: Metadata = {
  title: 'Memory Matrix 3D',
  description:
    'Play 3D Memory Matrix on MeDylan with 4 board sizes, initial peek countdown, combo multipliers, and smart hints.',
};

const MemoryMatchGame = dynamic(
  () => import('@/components/games/MemoryMatchGame').then((m) => m.MemoryMatchGame),
  { loading: () => <GameSkeleton /> }
);

export default function MemoryMatchPage() {
  return <MemoryMatchGame />;
}
