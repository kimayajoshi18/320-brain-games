import { useNavigate } from 'react-router'
import TaskHeader from '../../components/TaskHeader.tsx'
import { useAppState } from '../../state/context.ts'
import ExitLink from '../ExitLink.tsx'
import { gameHeading } from '../heading.ts'
import '../game.css'
import './NumbersHub.css'

export default function NumbersHub() {
  const { state } = useAppState()
  const navigate = useNavigate()
  const heading = gameHeading(state, 'numbers')

  return (
    <div className="game">
      <TaskHeader
        left={<ExitLink />}
        title={
          <>
            <span className="long">{heading.long}</span>
            <span className="short">{heading.short}</span>
          </>
        }
        right={null}
      />

      <main className="game-body numbers-hub">
        <h2 className="numbers-hub-title">Choose a game</h2>
        <div className="numbers-hub-cards">
          <button type="button" className="numbers-hub-card" onClick={() => navigate('/play/numbers/grid')}>
            <span className="numbers-hub-icon" aria-hidden="true">
              <svg viewBox="0 0 48 48">
                <rect x="4" y="4" width="40" height="40" fill="none" stroke="var(--ink)" strokeWidth="3" />
                <line x1="4" y1="18" x2="44" y2="18" stroke="var(--ink)" strokeWidth="2" />
                <line x1="4" y1="32" x2="44" y2="32" stroke="var(--ink)" strokeWidth="2" />
                <line x1="18" y1="4" x2="18" y2="44" stroke="var(--ink)" strokeWidth="2" />
                <line x1="32" y1="4" x2="32" y2="44" stroke="var(--ink)" strokeWidth="2" />
                <text x="11" y="14" textAnchor="middle" fontSize="10" fontWeight="800" fill="var(--ink)">4</text>
                <text x="25" y="28" textAnchor="middle" fontSize="10" fontWeight="800" fill="var(--ink)">7</text>
                <text x="38" y="42" textAnchor="middle" fontSize="10" fontWeight="800" fill="var(--ink)">2</text>
              </svg>
            </span>
            <b>Number Grid</b>
            <span className="numbers-hub-desc">Fill in the missing numbers</span>
          </button>

          <button type="button" className="numbers-hub-card" onClick={() => navigate('/play/numbers/expressions')}>
            <span className="numbers-hub-icon" aria-hidden="true">
              <svg viewBox="0 0 48 48">
                <text x="6" y="22" fontSize="14" fontWeight="900" fontFamily="var(--mono)" fill="var(--ink)">3+5</text>
                <text x="6" y="42" fontSize="14" fontWeight="900" fontFamily="var(--mono)" fill="var(--ink)">2×4</text>
                <text x="38" y="32" fontSize="16" fontWeight="900" fill="var(--muted)">=</text>
              </svg>
            </span>
            <b>Expression Equality</b>
            <span className="numbers-hub-desc">Equal or not equal?</span>
          </button>
        </div>
      </main>
    </div>
  )
}
