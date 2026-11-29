import type { Metadata } from 'next';
import dynamic from 'next/dynamic';
import { GameSkeleton } from '@/design/game-ui/GameSkeleton';

export const metadata: Metadata = {
  title: '2048 Fusion',
  description:
    'Play 2048 Fusion on MeDylan with 4 difficulty targets, undo, touch swipe, and AI best-direction hints.',
};

const Game2048 = dynamic(
  () => import('@/components/games/Game2048').then((m) => m.Game2048),
  { loading: () => <GameSkeleton /> }
);

export default function Game2048Page() {
  return <Game2048 />;
}
