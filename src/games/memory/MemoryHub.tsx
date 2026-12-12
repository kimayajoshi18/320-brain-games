import { useNavigate } from 'react-router'
import TaskHeader from '../../components/TaskHeader.tsx'
import { useAppState } from '../../state/context.ts'
import ExitLink from '../ExitLink.tsx'
import { gameHeading } from '../heading.ts'
import '../game.css'
import '../hub.css'

export default function MemoryHub() {
  const { state } = useAppState()
  const navigate = useNavigate()
  const heading = gameHeading(state, 'memory')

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

      <main className="game-body game-hub">
        <h2 className="game-hub-title">Choose a game</h2>
        <div className="game-hub-cards">
          <button type="button" className="game-hub-card" onClick={() => navigate('/play/memory/match')}>
            <span className="game-hub-icon" aria-hidden="true">
              <svg viewBox="0 0 48 48">
                <rect x="3" y="6" width="18" height="16" rx="2" fill="none" stroke="var(--ink)" strokeWidth="2.5" />
                <rect x="27" y="6" width="18" height="16" rx="2" fill="none" stroke="var(--ink)" strokeWidth="2.5" />
                <rect x="3" y="26" width="18" height="16" rx="2" fill="none" stroke="var(--ink)" strokeWidth="2.5" />
                <rect x="27" y="26" width="18" height="16" rx="2" fill="none" stroke="var(--ink)" strokeWidth="2.5" />
                <text x="12" y="18" textAnchor="middle" fontSize="11" fontWeight="900" fill="var(--ink)">?</text>
                <text x="36" y="18" textAnchor="middle" fontSize="11" fontWeight="900" fill="var(--ink)">?</text>
              </svg>
            </span>
            <b>Memory Match</b>
            <span className="game-hub-desc">Find the matching pairs</span>
          </button>

          <button type="button" className="game-hub-card" onClick={() => navigate('/play/memory/symbols')}>
            <span className="game-hub-icon" aria-hidden="true">
              <svg viewBox="0 0 48 48">
                <text x="8" y="20" fontSize="16" fontWeight="900" fill="var(--ink)">#</text>
                <text x="28" y="20" fontSize="16" fontWeight="900" fill="var(--ink)">@</text>
                <text x="18" y="40" fontSize="16" fontWeight="900" fill="var(--ink)">%</text>
                <line x1="8" y1="26" x2="40" y2="26" stroke="var(--ink)" strokeWidth="2" strokeDasharray="3 3" />
              </svg>
            </span>
            <b>Symbol Recall</b>
            <span className="game-hub-desc">Remember the symbol pairs</span>
          </button>
        </div>
      </main>
    </div>
  )
}
