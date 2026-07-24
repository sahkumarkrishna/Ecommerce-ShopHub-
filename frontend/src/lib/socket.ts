import { io, type Socket } from "socket.io-client"

const SOCKET_URL = import.meta.env.VITE_API_URL?.replace("/api/v1", "") || "http://localhost:5000"

let socket: Socket | null = null

export function getSocket(): Socket {
  if (socket && socket.connected) return socket
  if (!socket) {
    const token = localStorage.getItem("token")
    socket = io(SOCKET_URL, {
      auth: { token },
      withCredentials: true,
      autoConnect: false,
    })
  }
  if (!socket.connected) {
    const token = localStorage.getItem("token")
    if (token) {
      socket.auth = { token }
      socket.connect()
    }
  }
  return socket
}

export function disconnectSocket() {
  if (socket) {
    socket.disconnect()
    socket = null
  }
}

export function updateSocketToken() {
  if (socket) {
    const token = localStorage.getItem("token")
    if (token) {
      socket.auth = { token }
    } else {
      socket.disconnect()
    }
  }
}
