import { Navigate, useParams } from 'react-router'
import { isGameId } from '../data/games.ts'
import ColorGame from '../games/colors/ColorGame.tsx'
import ColorWordGame from '../games/colorword/ColorWordGame.tsx'
import ExpressionGame from '../games/expressions/ExpressionGame.tsx'
import MemoryGame from '../games/memory/MemoryGame.tsx'
import NumbersGame from '../games/numbers/NumbersGame.tsx'
import NumbersHub from '../games/numbers/NumbersHub.tsx'
import SymbolsGame from '../games/symbols/SymbolsGame.tsx'
import GamePlaceholder from '../games/GamePlaceholder.tsx'
import NumbersGame from '../games/numbers/NumbersGame.tsx'

export default function Play() {
  const { gameId, '*': sub } = useParams()
  if (!isGameId(gameId)) return <Navigate to="/home" replace />
  if (gameId === 'colors') return <ColorGame />
  if (gameId === 'memory') return <MemoryGame />
  if (gameId === 'numbers') {
    if (sub === 'expressions') return <ExpressionGame />
    if (sub === 'grid') return <NumbersGame />
    return <NumbersHub />
  }
  if (gameId === 'colorword') return <ColorWordGame />
  if (gameId === 'symbols') return <SymbolsGame />
  return <GamePlaceholder key={gameId} gameId={gameId} />
}
