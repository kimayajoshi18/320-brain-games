import { useNavigate } from 'react-router'
import TaskHeader from '../../components/TaskHeader.tsx'
import { useAppState } from '../../state/context.ts'
import ExitLink from '../ExitLink.tsx'
import { gameHeading } from '../heading.ts'
import '../game.css'
import '../hub.css'

export default function ColorsHub() {
  const { state } = useAppState()
  const navigate = useNavigate()
  const heading = gameHeading(state, 'colors')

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
          <button type="button" className="game-hub-card" onClick={() => navigate('/play/colors/spot')}>
            <span className="game-hub-icon" aria-hidden="true">
              <svg viewBox="0 0 48 48">
                <circle cx="16" cy="16" r="10" fill="#E05252" opacity="0.85" />
                <circle cx="32" cy="16" r="10" fill="#4A90D9" opacity="0.85" />
                <circle cx="24" cy="32" r="10" fill="#50B060" opacity="0.85" />
              </svg>
            </span>
            <b>Color Match</b>
            <span className="game-hub-desc">Spot the odd color out</span>
          </button>

          <button type="button" className="game-hub-card" onClick={() => navigate('/play/colors/word')}>
            <span className="game-hub-icon" aria-hidden="true">
              <svg viewBox="0 0 48 48">
                <text x="24" y="20" textAnchor="middle" fontSize="13" fontWeight="900" fill="#E05252">BLUE</text>
                <text x="24" y="40" textAnchor="middle" fontSize="13" fontWeight="900" fill="#4A90D9">RED</text>
              </svg>
            </span>
            <b>Color Word</b>
            <span className="game-hub-desc">Name the ink, not the word</span>
          </button>
        </div>
      </main>
    </div>
  )
}
