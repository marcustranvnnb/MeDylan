import type { Metadata } from 'next';
import dynamic from 'next/dynamic';
import { GameSkeleton } from '@/design/game-ui/GameSkeleton';

export const metadata: Metadata = {
  title: 'Brick Breaker Campaign',
  description:
    'Smash 15 handcrafted fortresses with TNT, Armored & Boss bricks plus Starship upgrades and tactical ricochet hints.',
};

const BrickBreakerGame = dynamic(
  () => import('@/components/games/BrickBreakerGame').then((m) => m.BrickBreakerGame),
  { loading: () => <GameSkeleton /> }
);

export default function BrickBreakerPage() {
  return <BrickBreakerGame />;
}
