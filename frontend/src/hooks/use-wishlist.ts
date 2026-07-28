import { useSyncExternalStore, useCallback } from "react"
import { api } from "@/lib/api"
import { useAuth } from "@/contexts/AuthContext"

const WISHLIST_KEY = "shophub_wishlist"

function loadWishlist(): string[] {
  try {
    const raw = localStorage.getItem(WISHLIST_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

function saveWishlist(ids: string[]) {
  localStorage.setItem(WISHLIST_KEY, JSON.stringify(ids))
}

let ids: string[] = loadWishlist()
let listeners: Array<() => void> = []

function emit() {
  listeners.forEach((l) => l())
  saveWishlist(ids)
}

function subscribe(cb: () => void) {
  listeners = [...listeners, cb]
  return () => {
    listeners = listeners.filter((l) => l !== cb)
  }
}

function getSnapshot() {
  return ids
}

export function useWishlist() {
  const list = useSyncExternalStore(subscribe, getSnapshot)
  const { user } = useAuth()

  const toggleWishlist = useCallback(async (id: string) => {
    const wasWishlisted = ids.includes(id)
    if (wasWishlisted) {
      ids = ids.filter((i) => i !== id)
    } else {
      ids = [...ids, id]
    }
    emit()
    try {
      if (user?.role === "customer") {
        if (wasWishlisted) {
          await api.removeMyWishlist(Number(id))
        } else {
          await api.addMyWishlist(Number(id))
        }
      } else {
        if (wasWishlisted) {
          await api.removeFromWishlist(Number(id))
        } else {
          await api.addToWishlist(Number(id))
        }
      }
    } catch { /* local-only fallback */ }
  }, [user?.role])

  const isWishlisted = useCallback(
    (id: string) => list.includes(id),
    [list]
  )

  const wishlistCount = list.length

  return { ids: list, toggleWishlist, isWishlisted, wishlistCount }
}
