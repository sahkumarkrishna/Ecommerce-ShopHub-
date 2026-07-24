import { useSyncExternalStore, useCallback } from "react"

type ToastVariant = "default" | "success" | "error" | "info" | "warning"

export interface Toast {
  id: string
  title?: string
  message: string
  variant: ToastVariant
  duration?: number
}

let toasts: Toast[] = []
let listeners: Array<() => void> = []

function emit() {
  listeners.forEach((l) => l())
}

export function toast(
  message: string,
  variantOrOptions: ToastVariant | { variant?: ToastVariant; title?: string; duration?: number } = "default"
) {
  const id = Math.random().toString(36).slice(2, 9)
  const opts =
    typeof variantOrOptions === "string"
      ? { variant: variantOrOptions }
      : variantOrOptions

  const newToast: Toast = {
    id,
    message,
    variant: opts.variant || "default",
    title: opts.title,
    duration: opts.duration || 3000,
  }

  toasts = [...toasts, newToast]
  emit()
  setTimeout(() => {
    toasts = toasts.filter((t) => t.id !== id)
    emit()
  }, newToast.duration)
}

export function dismiss(id: string) {
  toasts = toasts.filter((t) => t.id !== id)
  emit()
}

function subscribe(cb: () => void) {
  listeners = [...listeners, cb]
  return () => {
    listeners = listeners.filter((l) => l !== cb)
  }
}

function getSnapshot() {
  return toasts
}

export function useToast() {
  const list = useSyncExternalStore(subscribe, getSnapshot)
  const dismissAll = useCallback(() => {
    toasts = []
    emit()
  }, [])
  return { toasts: list, toast, dismiss, dismissAll }
}
