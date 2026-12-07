import WebSocket from 'ws'
import { EVENT_SOCKET_PING_MS } from '../shared/event-socket.js'

export function keepEventSocketAlive(
  socket: WebSocket,
  options: { keepalive?: string; onMissedPong?: () => void } = {},
): () => void {
  let awaitingPong = false
  const pong = () => { awaitingPong = false }
  const timer = setInterval(() => {
    if (socket.readyState !== WebSocket.OPEN) return
    if (awaitingPong) {
      options.onMissedPong?.()
      socket.terminate()
      return
    }
    awaitingPong = true
    socket.ping()
    if (options.keepalive) socket.send(options.keepalive)
  }, EVENT_SOCKET_PING_MS)
  timer.unref()
  const stop = () => {
    clearInterval(timer)
    socket.off('pong', pong)
    socket.off('close', stop)
  }
  socket.on('pong', pong)
  socket.once('close', stop)
  if (options.keepalive) socket.send(options.keepalive)
  return stop
}
