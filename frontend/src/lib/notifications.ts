export type NotificationVariant = "success" | "error"

export type NotificationItem = {
  id: string
  variant: NotificationVariant
  title: string
  description?: string
}

type Listener = () => void

const listeners = new Set<Listener>()
let notifications: NotificationItem[] = []
const timers = new Map<string, number>()

function emitChange() {
  for (const listener of listeners) {
    listener()
  }
}

export function dismissNotification(id: string) {
  const timer = timers.get(id)
  if (timer !== undefined) {
    window.clearTimeout(timer)
    timers.delete(id)
  }

  const next = notifications.filter((item) => item.id !== id)
  if (next.length !== notifications.length) {
    notifications = next
    emitChange()
  }
}

function pushNotification(
  variant: NotificationVariant,
  title: string,
  description?: string
) {
  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
  const durationMs = variant === "error" ? 5500 : 4000

  notifications = [...notifications.slice(-3), { id, variant, title, description }]
  emitChange()

  const timer = window.setTimeout(() => {
    dismissNotification(id)
  }, durationMs)
  timers.set(id, timer)

  return id
}

export const notify = {
  success: (title: string, description?: string) =>
    pushNotification("success", title, description),
  error: (title: string, description?: string) =>
    pushNotification("error", title, description),
}

export function subscribeNotifications(listener: Listener) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function getNotificationsSnapshot() {
  return notifications
}
