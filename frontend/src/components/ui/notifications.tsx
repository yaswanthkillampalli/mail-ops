import { useSyncExternalStore } from "react"
import { CircleCheck, TriangleAlert, X } from "lucide-react"

import { Button } from "@/components/ui/button"
import { cn } from "cn"
import {
  dismissNotification,
  getNotificationsSnapshot,
  subscribeNotifications,
} from "@/lib/notifications"

export function NotificationToaster() {
  const items = useSyncExternalStore(
    subscribeNotifications,
    getNotificationsSnapshot,
    getNotificationsSnapshot
  )

  if (items.length === 0) {
    return null
  }

  return (
    <div
      aria-label="Notifications"
      className="pointer-events-none fixed right-4 bottom-4 z-50 flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2"
    >
      {items.map((item) => {
        const isError = item.variant === "error"

        return (
          <div
            key={item.id}
            role={isError ? "alert" : "status"}
            aria-live={isError ? "assertive" : "polite"}
            className={cn(
              "pointer-events-auto flex items-start gap-3 rounded-xl border bg-popover/95 p-3.5 text-popover-foreground shadow-lg backdrop-blur animate-in fade-in-0 slide-in-from-bottom-2 duration-200",
              isError && "border-destructive/40"
            )}
          >
            {isError ? (
              <TriangleAlert
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0 text-destructive"
              />
            ) : (
              <CircleCheck
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0 text-emerald-500"
              />
            )}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium leading-5">{item.title}</p>
              {item.description ? (
                <p className="mt-0.5 text-xs leading-4 text-muted-foreground break-words">
                  {item.description}
                </p>
              ) : null}
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              className="-mt-0.5 -mr-1 shrink-0 text-muted-foreground hover:text-foreground"
              aria-label="Dismiss notification"
              onClick={() => dismissNotification(item.id)}
            >
              <X aria-hidden="true" />
            </Button>
          </div>
        )
      })}
    </div>
  )
}
