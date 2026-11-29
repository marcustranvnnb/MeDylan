import type { Metadata } from 'next';
import dynamic from 'next/dynamic';
import { GameSkeleton } from '@/design/game-ui/GameSkeleton';

export const metadata: Metadata = {
  title: 'Block Puzzle Campaign',
  description:
    'Play Block Puzzle Campaign across 15 objective levels + Endless mode with Hammer, Bomb 3×3 & Rotate upgrades.',
};

const BlockBlastGame = dynamic(
  () => import('@/components/games/BlockBlastGame').then((m) => m.BlockBlastGame),
  { loading: () => <GameSkeleton /> }
);

export default function BlockBlastPage() {
  return <BlockBlastGame />;
}
