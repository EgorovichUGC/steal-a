import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Button, GhostButton } from '../ui/Button'
import type { RoomState } from '../lib/socket'
import { getSocket } from '../lib/socket'

const NAME_KEY = 'sad:name'

function formatMs(ms: number) {
  if (ms <= 0) return '0.0'
  return (ms / 1000).toFixed(1)
}

export function MatchPage() {
  const navigate = useNavigate()
  const { roomId } = useParams()

  const name = useMemo(() => {
    const saved = localStorage.getItem(NAME_KEY)
    return saved?.trim() || ''
  }, [])

  const [socketId, setSocketId] = useState<string | null>(null)
  const [state, setState] = useState<RoomState | null>(null)
  const [connected, setConnected] = useState(false)
  const [now, setNow] = useState(() => Date.now())
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 100)
    return () => clearInterval(t)
  }, [])

  useEffect(() => {
    if (!roomId) return
    if (!name) {
      navigate('/play')
      return
    }

    const s = getSocket(name)

    const onConnect = () => setConnected(true)
    const onDisconnect = () => setConnected(false)

    s.on('connect', onConnect)
    s.on('disconnect', onDisconnect)
    s.on('hello', ({ you }) => setSocketId(you.id))
    s.on('room_state', (payload) => {
      setError(null)
      setState(payload)
    })
    s.on('match_result', () => {
      // room_state will contain final phase/result
    })
    s.on('error_message', ({ message }) => setError(message))

    queueMicrotask(() => setConnected(s.connected))
    s.emit('room_join', { roomId })

    return () => {
      s.off('connect', onConnect)
      s.off('disconnect', onDisconnect)
      s.off('hello')
      s.off('room_state')
      s.off('match_result')
      s.off('error_message')
    }
  }, [name, navigate, roomId])

  const you = state?.players.find((p) => p.socketId === socketId) || null
  const opponent =
    state?.players.find((p) => p.socketId && p.socketId !== socketId) || null

  const msToStart =
    state?.startAt != null ? Math.max(0, state.startAt - now) : null
  const canSteal =
    !!state && state.phase === 'live' && socketId != null && you != null

  const winnerSocketId =
    state?.phase === 'finished'
      ? Object.entries(state.steals)
          .filter(([, t]) => typeof t === 'number')
          .sort((a, b) => (a[1]! as number) - (b[1]! as number))[0]?.[0] ?? null
      : null

  const winnerName =
    winnerSocketId && state
      ? state.players.find((p) => p.socketId === winnerSocketId)?.name ?? null
      : null

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="text-xs text-white/50">Комната</div>
          <div className="mt-1 font-mono text-sm text-white/70">{roomId}</div>
        </div>
        <div className="flex items-center gap-2">
          <div className="text-xs text-white/60">
            {connected ? (
              <span className="text-emerald-300/90">● подключено</span>
            ) : (
              <span className="text-white/40">● не подключено</span>
            )}
          </div>
          <Link to="/play">
            <GhostButton>Назад</GhostButton>
          </Link>
        </div>
      </div>

      {error ? (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          {error}
        </div>
      ) : null}

      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-white/10 bg-white/5 p-6">
          <div className="text-xs text-white/50">Ты</div>
          <div className="mt-1 text-xl font-bold">{you?.name ?? name}</div>
          <div className="mt-3 text-xs text-white/60">
            Готовность:{' '}
            {you?.ready ? (
              <span className="text-emerald-300/90">готов</span>
            ) : (
              <span className="text-white/40">не готов</span>
            )}
          </div>
          <div className="mt-4">
            <Button
              disabled={!state || !socketId || !you || state.phase !== 'lobby'}
              onClick={() => {
                if (!state || !you) return
                getSocket(name).emit('player_ready', { ready: !you.ready })
              }}
            >
              {you?.ready ? 'Снять готовность' : 'Я готов'}
            </Button>
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-white/5 p-6">
          <div className="text-xs text-white/50">Соперник</div>
          <div className="mt-1 text-xl font-bold">
            {opponent?.name ?? 'Ожидание...'}
          </div>
          <div className="mt-3 text-xs text-white/60">
            Готовность:{' '}
            {opponent ? (
              opponent.ready ? (
                <span className="text-emerald-300/90">готов</span>
              ) : (
                <span className="text-white/40">не готов</span>
              )
            ) : (
              <span className="text-white/40">—</span>
            )}
          </div>
        </div>
      </div>

      <div className="rounded-3xl border border-white/10 bg-white/5 p-8 text-center">
        <div className="text-xs uppercase tracking-widest text-white/40">
          {state?.phase === 'lobby' ? 'Лобби' : null}
          {state?.phase === 'countdown' ? 'Отсчёт' : null}
          {state?.phase === 'live' ? 'Игра' : null}
          {state?.phase === 'finished' ? 'Финиш' : null}
        </div>

        <div className="mt-3 text-3xl font-extrabold tracking-tight md:text-5xl">
          {state?.phase === 'countdown' && msToStart != null
            ? `Старт через ${formatMs(msToStart)}с`
            : state?.phase === 'live'
              ? 'Жми!'
              : state?.phase === 'finished'
                ? winnerName
                  ? `Победил: ${winnerName}`
                  : 'Ничья'
                : 'Готовы?'}
        </div>

        <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Button
            disabled={!canSteal}
            className="w-full max-w-sm py-4 text-base sm:w-auto"
            onClick={() => getSocket(name).emit('steal')}
          >
            STEAL A DROP
          </Button>

          {state?.phase === 'finished' ? (
            <GhostButton onClick={() => getSocket(name).emit('rematch')}>
              Реванш
            </GhostButton>
          ) : null}
        </div>

        <div className="mt-6 text-xs text-white/50">
          Твой клик:{' '}
          {socketId && state?.steals[socketId] != null ? (
            <span className="text-white/70">
              {(state.steals[socketId] as number) - (state.startAt ?? 0)}ms
            </span>
          ) : (
            <span className="text-white/40">—</span>
          )}
        </div>
      </div>
    </div>
  )
}

