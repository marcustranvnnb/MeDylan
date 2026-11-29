import type { Metadata } from 'next';
import dynamic from 'next/dynamic';
import { GameSkeleton } from '@/design/game-ui/GameSkeleton';

export const metadata: Metadata = {
  title: 'Sudoku Logic',
  description:
    'Classic 9×9 unique-solution Sudoku with smart deduction hints, pencil notes, and 4 difficulty levels.',
};

const SudokuGame = dynamic(
  () => import('@/components/games/SudokuGame').then((m) => m.SudokuGame),
  { loading: () => <GameSkeleton /> }
);

export default function SudokuPage() {
  return <SudokuGame />;
}
