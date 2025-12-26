import { io, type Socket } from 'socket.io-client'
import { API_URL } from './config'

export type ServerToClientEvents = {
  hello: (payload: { serverTime: number; you: { id: string; name: string } }) => void
  queue_state: (payload: { inQueue: boolean; queueSize: number }) => void
  match_found: (payload: { roomId: string }) => void
  room_state: (payload: RoomState) => void
  match_result: (payload: { roomId: string; winnerSocketId: string | null }) => void
  error_message: (payload: { message: string }) => void
}

export type ClientToServerEvents = {
  set_name: (payload: { name: string }) => void
  queue_join: () => void
  queue_leave: () => void
  room_join: (payload: { roomId: string }) => void
  player_ready: (payload: { ready: boolean }) => void
  steal: () => void
  rematch: () => void
}

export type RoomState = {
  roomId: string
  phase: 'lobby' | 'countdown' | 'live' | 'finished'
  startAt: number | null
  players: Array<{ socketId: string; name: string; ready: boolean }>
  steals: Record<string, number | null>
}

let socket: Socket<ServerToClientEvents, ClientToServerEvents> | null = null
let currentName: string | null = null

export function getSocket(name: string) {
  if (socket && currentName === name) return socket

  if (socket) {
    socket.disconnect()
    socket = null
  }

  currentName = name
  socket = io(API_URL, {
    transports: ['websocket'],
    autoConnect: true,
    withCredentials: false,
  })

  socket.emit('set_name', { name })
  return socket
}

export function closeSocket() {
  socket?.disconnect()
  socket = null
  currentName = null
}

