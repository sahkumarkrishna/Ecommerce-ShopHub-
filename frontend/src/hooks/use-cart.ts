import { useSyncExternalStore, useCallback } from "react"
import { api } from "@/lib/api"

export interface CartItem {
  id: string
  name: string
  price: number
  image: string
  quantity: number
}

const CART_KEY = "shophub_cart"

function loadCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(CART_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

function saveCart(items: CartItem[]) {
  localStorage.setItem(CART_KEY, JSON.stringify(items))
}

let items: CartItem[] = loadCart()
let listeners: Array<() => void> = []

function emit() {
  listeners.forEach((l) => l())
  saveCart(items)
}

function subscribe(cb: () => void) {
  listeners = [...listeners, cb]
  return () => {
    listeners = listeners.filter((l) => l !== cb)
  }
}

function getSnapshot() {
  return items
}

export function useCart() {
  const list = useSyncExternalStore(subscribe, getSnapshot)

  const addItem = useCallback(async (item: Omit<CartItem, "quantity">, quantity: number = 1) => {
    const existing = items.find((i) => i.id === item.id)
    if (existing) {
      items = items.map((i) =>
        i.id === item.id ? { ...i, quantity: i.quantity + quantity } : i
      )
    } else {
      items = [...items, { ...item, quantity }]
    }
    emit()
    try {
      await api.addToCart({ productId: Number(item.id), quantity })
    } catch { /* local-only fallback */ }
  }, [])

  const removeItem = useCallback(async (id: string) => {
    items = items.filter((i) => i.id !== id)
    emit()
    try {
      const res: any = await api.getCart()
      const cartItems = res?.data?.items ?? (Array.isArray(res?.data) ? res.data : [])
      const serverItem = cartItems.find((ci: any) => String(ci.product_id) === String(id) || String(ci.id) === String(id))
      if (serverItem) {
        await api.removeFromCart(serverItem.id)
      }
    } catch { /* ignore */ }
  }, [])

  const updateQuantity = useCallback(async (id: string, quantity: number) => {
    if (quantity <= 0) {
      items = items.filter((i) => i.id !== id)
    } else {
      items = items.map((i) => (i.id === id ? { ...i, quantity } : i))
    }
    emit()
    try {
      const res: any = await api.getCart()
      const cartItems = res?.data?.items ?? (Array.isArray(res?.data) ? res.data : [])
      const serverItem = cartItems.find((ci: any) => String(ci.product_id) === String(id) || String(ci.id) === String(id))
      if (serverItem) {
        await api.updateCartItem(serverItem.id, { quantity })
      }
    } catch { /* ignore */ }
  }, [])

  const clearCart = useCallback(async () => {
    items = []
    emit()
    try { await api.clearCart() } catch { /* ignore */ }
  }, [])

  const cartCount = list.reduce((sum, i) => sum + i.quantity, 0)
  const cartTotal = list.reduce((sum, i) => sum + i.price * i.quantity, 0)

  return { items: list, addItem, removeItem, updateQuantity, clearCart, cartCount, cartTotal }
}
