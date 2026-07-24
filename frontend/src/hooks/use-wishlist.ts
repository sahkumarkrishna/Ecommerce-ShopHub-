import { useSyncExternalStore, useCallback } from "react"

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

  const toggleWishlist = useCallback((id: string) => {
    if (ids.includes(id)) {
      ids = ids.filter((i) => i !== id)
    } else {
      ids = [...ids, id]
    }
    emit()
  }, [])

  const isWishlisted = useCallback(
    (id: string) => list.includes(id),
    [list]
  )

  const wishlistCount = list.length

  return { ids: list, toggleWishlist, isWishlisted, wishlistCount }
}
