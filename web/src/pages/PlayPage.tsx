import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, GhostButton } from '../ui/Button'
import { getSocket } from '../lib/socket'

const NAME_KEY = 'sad:name'

function sanitizeName(input: string) {
  const trimmed = input.trim().slice(0, 18)
  return trimmed.replace(/\s+/g, ' ')
}

export function PlayPage() {
  const navigate = useNavigate()

  const initialName = useMemo(() => {
    const saved = localStorage.getItem(NAME_KEY)
    return saved ? sanitizeName(saved) : ''
  }, [])

  const [name, setName] = useState(initialName)
  const [connected, setConnected] = useState(false)
  const [inQueue, setInQueue] = useState(false)
  const [queueSize, setQueueSize] = useState(0)
  const [error, setError] = useState<string | null>(null)

  const canPlay = name.trim().length >= 2

  useEffect(() => {
    if (!canPlay) return

    const s = getSocket(name)

    const onConnect = () => setConnected(true)
    const onDisconnect = () => setConnected(false)

    s.on('connect', onConnect)
    s.on('disconnect', onDisconnect)
    s.on('queue_state', (payload) => {
      setInQueue(payload.inQueue)
      setQueueSize(payload.queueSize)
    })
    s.on('match_found', ({ roomId }) => {
      setError(null)
      navigate(`/match/${roomId}`)
    })
    s.on('error_message', ({ message }) => setError(message))

    queueMicrotask(() => setConnected(s.connected))

    return () => {
      s.off('connect', onConnect)
      s.off('disconnect', onDisconnect)
      s.off('queue_state')
      s.off('match_found')
      s.off('error_message')
    }
  }, [canPlay, name, navigate])

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="rounded-3xl border border-white/10 bg-white/5 p-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="text-xs text-white/50">PvP 1v1</div>
            <h2 className="mt-1 text-2xl font-bold">Поиск матча</h2>
          </div>
          <div className="text-xs text-white/60">
            {connected ? (
              <span className="text-emerald-300/90">● подключено</span>
            ) : (
              <span className="text-white/40">● не подключено</span>
            )}
          </div>
        </div>

        <div className="mt-5 grid gap-3">
          <label className="grid gap-2">
            <span className="text-xs text-white/60">Никнейм</span>
            <input
              value={name}
              onChange={(e) => {
                const v = sanitizeName(e.target.value)
                setName(v)
                localStorage.setItem(NAME_KEY, v)
              }}
              placeholder="Например: Egorovich"
              className="h-11 rounded-xl border border-white/10 bg-black/20 px-4 text-sm text-white outline-none placeholder:text-white/30 focus:ring-2 focus:ring-indigo-400/40"
            />
          </label>

          {error ? (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
              {error}
            </div>
          ) : null}

          <div className="flex flex-col gap-3 sm:flex-row">
            <Button
              disabled={!canPlay || !connected || inQueue}
              className="w-full sm:w-auto"
              onClick={() => {
                setError(null)
                const s = getSocket(name)
                s.emit('queue_join')
              }}
            >
              Найти матч
            </Button>
            <GhostButton
              disabled={!connected || !inQueue}
              className="w-full sm:w-auto"
              onClick={() => {
                setError(null)
                const s = getSocket(name)
                s.emit('queue_leave')
              }}
            >
              Выйти из очереди
            </GhostButton>
          </div>

          <div className="text-xs leading-relaxed text-white/50">
            В очереди: <span className="text-white/70">{queueSize}</span>. Чтобы
            протестировать локально — открой сайт в двух вкладках и найди матч с
            двух сторон.
          </div>
        </div>
      </div>
    </div>
  )
}

