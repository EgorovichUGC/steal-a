import 'dotenv/config'
import cors from 'cors'
import express from 'express'
import http from 'http'
import { nanoid } from 'nanoid'
import { Server } from 'socket.io'

type Phase = 'lobby' | 'countdown' | 'live' | 'finished'

type Player = {
  socketId: string
  name: string
  ready: boolean
}

type Room = {
  roomId: string
  phase: Phase
  startAt: number | null
  players: Player[]
  steals: Record<string, number | null>
  countdownTimer?: NodeJS.Timeout
  autoFinishTimer?: NodeJS.Timeout
}

type RoomStatePublic = {
  roomId: string
  phase: Phase
  startAt: number | null
  players: Array<{ socketId: string; name: string; ready: boolean }>
  steals: Record<string, number | null>
}

const PORT = Number(process.env.PORT || 3001)
const CORS_ORIGIN = (process.env.CORS_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean)

const app = express()
app.use(express.json())
app.use(
  cors({
    origin: CORS_ORIGIN,
    credentials: false,
  }),
)

app.get('/health', (_req, res) => {
  res.json({ ok: true, time: Date.now() })
})

const server = http.createServer(app)
const io = new Server(server, {
  cors: { origin: CORS_ORIGIN, credentials: false },
})

const queue: string[] = []
const socketName = new Map<string, string>()
const socketToRoom = new Map<string, string>()
const rooms = new Map<string, Room>()

function safeName(raw: unknown) {
  const s = String(raw ?? '')
    .trim()
    .slice(0, 18)
  return s.length >= 2 ? s : 'Player'
}

function roomPublic(room: Room): RoomStatePublic {
  return {
    roomId: room.roomId,
    phase: room.phase,
    startAt: room.startAt,
    players: room.players.map((p) => ({
      socketId: p.socketId,
      name: p.name,
      ready: p.ready,
    })),
    steals: room.steals,
  }
}

function emitQueueState(socketId: string) {
  io.to(socketId).emit('queue_state', {
    inQueue: queue.includes(socketId),
    queueSize: queue.length,
  })
}

function broadcastQueueSize() {
  for (const socketId of queue) emitQueueState(socketId)
}

function emitRoomState(room: Room) {
  io.to(room.roomId).emit('room_state', roomPublic(room))
}

function clearTimers(room: Room) {
  if (room.countdownTimer) clearTimeout(room.countdownTimer)
  if (room.autoFinishTimer) clearTimeout(room.autoFinishTimer)
  room.countdownTimer = undefined
  room.autoFinishTimer = undefined
}

function finishRoom(room: Room, winnerSocketId: string | null) {
  clearTimers(room)
  room.phase = 'finished'
  emitRoomState(room)
  io.to(room.roomId).emit('match_result', { roomId: room.roomId, winnerSocketId })
}

function maybeStart(room: Room) {
  if (room.players.length !== 2) return
  if (room.phase !== 'lobby') return
  if (!room.players.every((p) => p.ready)) return

  clearTimers(room)
  room.phase = 'countdown'
  room.startAt = Date.now() + 3000
  room.steals = Object.fromEntries(room.players.map((p) => [p.socketId, null]))
  emitRoomState(room)

  room.countdownTimer = setTimeout(() => {
    if (room.phase !== 'countdown') return
    room.phase = 'live'
    emitRoomState(room)
  }, Math.max(0, room.startAt - Date.now()))

  room.autoFinishTimer = setTimeout(() => {
    if (room.phase !== 'live') return
    finishRoom(room, null)
  }, 15000)
}

function createRoom(aSocketId: string, bSocketId: string) {
  const roomId = nanoid(10)
  const aName = socketName.get(aSocketId) || 'Player A'
  const bName = socketName.get(bSocketId) || 'Player B'

  const room: Room = {
    roomId,
    phase: 'lobby',
    startAt: null,
    players: [
      { socketId: aSocketId, name: aName, ready: false },
      { socketId: bSocketId, name: bName, ready: false },
    ],
    steals: { [aSocketId]: null, [bSocketId]: null },
  }

  rooms.set(roomId, room)
  socketToRoom.set(aSocketId, roomId)
  socketToRoom.set(bSocketId, roomId)

  io.sockets.sockets.get(aSocketId)?.join(roomId)
  io.sockets.sockets.get(bSocketId)?.join(roomId)

  io.to(aSocketId).emit('match_found', { roomId })
  io.to(bSocketId).emit('match_found', { roomId })
  emitRoomState(room)
}

function removeFromQueue(socketId: string) {
  const idx = queue.indexOf(socketId)
  if (idx >= 0) queue.splice(idx, 1)
}

io.on('connection', (socket) => {
  socketName.set(socket.id, 'Player')

  socket.emit('hello', {
    serverTime: Date.now(),
    you: { id: socket.id, name: socketName.get(socket.id) || 'Player' },
  })
  emitQueueState(socket.id)

  socket.on('set_name', (payload) => {
    const name = safeName(payload?.name)
    socketName.set(socket.id, name)
    socket.emit('hello', {
      serverTime: Date.now(),
      you: { id: socket.id, name },
    })

    const roomId = socketToRoom.get(socket.id)
    if (roomId) {
      const room = rooms.get(roomId)
      const player = room?.players.find((p) => p.socketId === socket.id)
      if (room && player) {
        player.name = name
        emitRoomState(room)
      }
    }
  })

  socket.on('queue_join', () => {
    if (socketToRoom.has(socket.id)) {
      io.to(socket.id).emit('error_message', {
        message: 'Ты уже в комнате. Выйди из матча, чтобы снова искать.',
      })
      return
    }
    if (!queue.includes(socket.id)) queue.push(socket.id)
    emitQueueState(socket.id)

    // matchmake
    while (queue.length >= 2) {
      const a = queue.shift()!
      const b = queue.shift()!
      if (a === b) continue
      createRoom(a, b)
    }
    broadcastQueueSize()
  })

  socket.on('queue_leave', () => {
    removeFromQueue(socket.id)
    emitQueueState(socket.id)
    broadcastQueueSize()
  })

  socket.on('room_join', ({ roomId }) => {
    const id = String(roomId || '').trim()
    if (!id) return

    const room = rooms.get(id)
    if (!room) {
      io.to(socket.id).emit('error_message', { message: 'Комната не найдена.' })
      return
    }

    socket.join(id)

    const existing = room.players.find((p) => p.socketId === socket.id)
    if (!existing) {
      if (room.players.length >= 2) {
        io.to(socket.id).emit('error_message', {
          message: 'Комната заполнена.',
        })
        return
      }

      const name = socketName.get(socket.id) || 'Player'
      room.players.push({ socketId: socket.id, name, ready: false })
      room.steals[socket.id] = null
      socketToRoom.set(socket.id, id)
    } else {
      socketToRoom.set(socket.id, id)
    }

    emitRoomState(room)
  })

  socket.on('player_ready', ({ ready }) => {
    const roomId = socketToRoom.get(socket.id)
    if (!roomId) return
    const room = rooms.get(roomId)
    if (!room) return
    if (room.phase !== 'lobby') return

    const player = room.players.find((p) => p.socketId === socket.id)
    if (!player) return
    player.ready = !!ready
    emitRoomState(room)
    maybeStart(room)
  })

  socket.on('steal', () => {
    const roomId = socketToRoom.get(socket.id)
    if (!roomId) return
    const room = rooms.get(roomId)
    if (!room) return
    if (room.phase !== 'live' && room.phase !== 'countdown') return

    const now = Date.now()
    if (room.startAt && now < room.startAt) return

    if (room.phase === 'countdown') {
      room.phase = 'live'
      emitRoomState(room)
    }

    if (room.phase !== 'live') return
    if (room.steals[socket.id] != null) return

    room.steals[socket.id] = now
    finishRoom(room, socket.id)
  })

  socket.on('rematch', () => {
    const roomId = socketToRoom.get(socket.id)
    if (!roomId) return
    const room = rooms.get(roomId)
    if (!room) return
    if (room.players.length !== 2) return

    clearTimers(room)
    room.phase = 'lobby'
    room.startAt = null
    for (const p of room.players) p.ready = false
    room.steals = Object.fromEntries(room.players.map((p) => [p.socketId, null]))
    emitRoomState(room)
  })

  socket.on('disconnect', () => {
    removeFromQueue(socket.id)
    broadcastQueueSize()

    const roomId = socketToRoom.get(socket.id)
    socketToRoom.delete(socket.id)
    socketName.delete(socket.id)

    if (!roomId) return
    const room = rooms.get(roomId)
    if (!room) return

    // remove player
    room.players = room.players.filter((p) => p.socketId !== socket.id)
    delete room.steals[socket.id]

    if (room.players.length === 0) {
      clearTimers(room)
      rooms.delete(roomId)
      return
    }

    // if match was running, remaining player wins by disconnect
    const remaining = room.players[0]
    if (room.phase === 'countdown' || room.phase === 'live' || room.phase === 'lobby') {
      room.phase = 'finished'
      room.startAt = room.startAt ?? Date.now()
      room.steals[remaining.socketId] = room.steals[remaining.socketId] ?? Date.now()
      finishRoom(room, remaining.socketId)
    } else {
      emitRoomState(room)
    }

    // cleanup after some time
    setTimeout(() => {
      const r = rooms.get(roomId)
      if (!r) return
      if (r.players.length <= 1 && r.phase === 'finished') {
        rooms.delete(roomId)
      }
    }, 60_000)
  })
})

server.listen(PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`[server] listening on http://localhost:${PORT}`)
  // eslint-disable-next-line no-console
  console.log(`[server] CORS origins: ${CORS_ORIGIN.join(', ')}`)
})

