import { useEffect, useReducer, useState } from 'react'
import Grid from './components/Grid'
import {
  createInitialState,
  gameReducer,
  inBounds,
} from './logic/gameReducer'
import './App.css'

const TRACKER_REVEAL_MS = 650

const KEY_MOVES = {
  arrowup: [0, 1],
  w: [0, 1],
  arrowdown: [0, -1],
  s: [0, -1],
  arrowleft: [-1, 0],
  a: [-1, 0],
  arrowright: [1, 0],
  d: [1, 0],
}

function App() {
  const [state, dispatch] = useReducer(gameReducer, null, createInitialState)
  const [debugReveal, setDebugReveal] = useState(false)
  const trackerReveal = state.trackerReveal
  const lightsOut = trackerReveal && state.turns > 0 && state.turns % 7 === 0
  const trackerNearPlayer =
    state.status === 'playing' &&
    Math.max(
      Math.abs(state.player.x - state.enemy.x),
      Math.abs(state.player.y - state.enemy.y),
    ) <= 2

  function moveBy(dx, dy) {
    if (trackerReveal || state.strikeZone) return
    if (state.status !== 'playing') return
    if (!inBounds(state.player.x + dx, state.player.y + dy)) return
    dispatch({
      type: 'MOVE',
      dx,
      dy,
      roll: Math.random(),
    })
  }

  function onCellClick(x, y) {
    moveBy(x - state.player.x, y - state.player.y)
  }

  useEffect(() => {
    if (!state.flash) return undefined
    const id = setTimeout(() => dispatch({ type: 'CLEAR_FLASH' }), 450)
    return () => clearTimeout(id)
  }, [state.flash])

  useEffect(() => {
    if (!state.strikeZone) return undefined
    const id = setTimeout(() => dispatch({ type: 'CLEAR_STRIKE_ZONE' }), 400)
    return () => clearTimeout(id)
  }, [state.strikeZone])

  useEffect(() => {
    if (!state.bloodTrail || state.status === 'gameover') return undefined
    const id = setTimeout(() => dispatch({ type: 'CLEAR_BLOOD_TRAIL' }), 650)
    return () => clearTimeout(id)
  }, [state.bloodTrail, state.status])

  useEffect(() => {
    if (state.status !== 'playing' || !trackerReveal) return undefined

    const id = setTimeout(() => dispatch({ type: 'CLEAR_TRACKER_REVEAL' }), TRACKER_REVEAL_MS)
    return () => clearTimeout(id)
  }, [state.status, trackerReveal])

  useEffect(() => {
    function onKeyDown(event) {
      if (event.key === 'Enter' && state.status === 'gameover') {
        event.preventDefault()
        dispatch({ type: 'RESTART' })
        return
      }

      if (trackerReveal || state.strikeZone) return

      const move = KEY_MOVES[event.key.toLowerCase()]
      if (move) {
        event.preventDefault()
        const [dx, dy] = move
        if (state.status !== 'playing') return
        if (!inBounds(state.player.x + dx, state.player.y + dy)) return
        dispatch({ type: 'MOVE', dx, dy, roll: Math.random() })
        return
      }
      if (event.key === ' ' || event.code === 'Space') {
        event.preventDefault()
        if (state.status !== 'playing' || trackerReveal) return
        dispatch({ type: 'STRIKE', roll: Math.random() })
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [state, trackerReveal])

  return (
    <main className={lightsOut ? 'app lights-out-app' : 'app'}>
      <header className="hud">
        <div className="title-row">
          <h1 className={trackerNearPlayer ? 'tracker-title tracker-found' : 'tracker-title'}>
            {trackerNearPlayer ? 'I found you.' : 'Tracker'}
          </h1>
          <p className={trackerNearPlayer ? 'tagline threat-hidden' : 'tagline'}>
            <span className="tagline-threat">You can run, but you can't hide. I'll find you...</span>
          </p>
          <p className={trackerNearPlayer ? 'tagline threat-hidden' : 'tagline'}>
            <span className="tagline-threat">Just when you think it's over, I'm standing right behind you...</span>
          </p>
        </div>

        <div className="stats">
          <div>
            <span className="stat-label">Distance Traveled</span>
            <strong className="stat-value">{state.turns} steps</strong>
          </div>
          <button
            type="button"
            className={debugReveal ? 'reveal-switch on' : 'reveal-switch'}
            role="switch"
            aria-label="Reveal tracker"
            aria-checked={debugReveal}
            onClick={() => setDebugReveal((open) => !open)}
          >
            <span>Easy Mode</span>
            <span className="switch-track" aria-hidden="true">
              <span className="switch-thumb" />
            </span>
          </button>
        </div>
      </header>

      <div className="board-wrap">
        <Grid
          player={state.player}
          enemy={state.enemy}
          reveal={debugReveal || trackerReveal}
          showFullBoard={trackerReveal && state.turns === 0}
          lightsOut={lightsOut}
          trackerNearPlayer={trackerNearPlayer}
          paused={trackerReveal || Boolean(state.strikeZone)}
          flash={state.flash}
          bloodTrail={state.status === 'gameover' ? (state.bloodTrail || state.enemyPath) : state.bloodTrail}
          strikeZone={state.strikeZone}
          status={state.status}
          onCellClick={onCellClick}
        />
        {state.status === 'gameover' && (
          <div className="game-over">
            <h2>You're dead</h2>
            <button className="try-again" type="button" onClick={() => dispatch({ type: 'RESTART' })}>
              Enter
            </button>
          </div>
        )}
      </div>
    </main>
  )
}

export default App
