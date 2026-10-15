import { useSweep } from './state/useSweep'
import IntroScreen from './components/IntroScreen'
import SweepScreen from './components/SweepScreen'
import RemovalReview from './components/RemovalReview'
import DoneScreen from './components/DoneScreen'
import OpenModal from './components/OpenModal'

export default function App(): React.JSX.Element {
  const sweep = useSweep()
  const { state, dispatch, pickAndLoadFolder } = sweep
  const current = state.queue[state.index]

  return (
    <div
      style={{
        width: '100vw',
        height: '100vh',
        background: 'radial-gradient(1200px 700px at 80% -10%, #16181f, #0C0D11 60%)',
        color: '#E8EAF0',
        fontFamily: "'Space Grotesk', sans-serif",
        position: 'relative',
        overflow: 'hidden'
      }}
    >
      {state.phase === 'intro' && (
        <IntroScreen notice={state.notice} onPickFolder={pickAndLoadFolder} />
      )}
      {state.phase === 'sweeping' && <SweepScreen sweep={sweep} />}
      {(state.phase === 'review' || state.phase === 'deleting') && <RemovalReview sweep={sweep} />}
      {state.phase === 'done' && <DoneScreen sweep={sweep} />}
      {state.expanded && current && (
        <OpenModal entry={current} onClose={() => dispatch({ type: 'CLOSE' })} />
      )}
    </div>
  )
}
