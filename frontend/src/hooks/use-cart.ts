import { useSyncExternalStore, useCallback } from "react"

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

  const addItem = useCallback((item: Omit<CartItem, "quantity">) => {
    const existing = items.find((i) => i.id === item.id)
    if (existing) {
      items = items.map((i) =>
        i.id === item.id ? { ...i, quantity: i.quantity + 1 } : i
      )
    } else {
      items = [...items, { ...item, quantity: 1 }]
    }
    emit()
  }, [])

  const removeItem = useCallback((id: string) => {
    items = items.filter((i) => i.id !== id)
    emit()
  }, [])

  const updateQuantity = useCallback((id: string, quantity: number) => {
    if (quantity <= 0) {
      items = items.filter((i) => i.id !== id)
    } else {
      items = items.map((i) => (i.id === id ? { ...i, quantity } : i))
    }
    emit()
  }, [])

  const clearCart = useCallback(() => {
    items = []
    emit()
  }, [])

  const cartCount = list.reduce((sum, i) => sum + i.quantity, 0)
  const cartTotal = list.reduce((sum, i) => sum + i.price * i.quantity, 0)

  return { items: list, addItem, removeItem, updateQuantity, clearCart, cartCount, cartTotal }
}
