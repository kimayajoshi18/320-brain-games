import { Navigate, useParams } from 'react-router'
import { isCategoryId } from '../data/games.ts'
import ColorGame from '../games/colors/ColorGame.tsx'
import ColorsHub from '../games/colors/ColorsHub.tsx'
import ColorWordGame from '../games/colorword/ColorWordGame.tsx'
import ExpressionGame from '../games/expressions/ExpressionGame.tsx'
import MemoryGame from '../games/memory/MemoryGame.tsx'
import MemoryHub from '../games/memory/MemoryHub.tsx'
import NumbersGame from '../games/numbers/NumbersGame.tsx'
import NumbersHub from '../games/numbers/NumbersHub.tsx'
import SymbolsGame from '../games/symbols/SymbolsGame.tsx'

export default function Play() {
  const { gameId, '*': sub } = useParams()
  if (!isCategoryId(gameId)) return <Navigate to="/home" replace />
  if (gameId === 'memory') {
    if (sub === 'match') return <MemoryGame />
    if (sub === 'symbols') return <SymbolsGame />
    return <MemoryHub />
  }
  if (gameId === 'colors') {
    if (sub === 'spot') return <ColorGame />
    if (sub === 'word') return <ColorWordGame />
    return <ColorsHub />
  }
  if (gameId === 'numbers') {
    if (sub === 'expressions') return <ExpressionGame />
    if (sub === 'grid') return <NumbersGame />
    return <NumbersHub />
  }
  return <Navigate to="/home" replace />
}
