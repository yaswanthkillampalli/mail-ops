import { Badge } from "@/components/ui/badge"
import { cn } from "cn"
import { formatDateTime, priorityVariant } from "@/lib/formatters"
import type { EmailRecord } from "@/features/inbox/inbox.types"

export function EmailRow({
  email,
  active,
  onSelect,
}: {
  email: EmailRecord
  active: boolean
  onSelect: () => void
}) {
  const isUnread = email.status.toLowerCase() === "unread"

  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onSelect}
      className={cn(
        "flex w-full flex-col gap-2 border-b px-4 py-4 text-left transition-colors last:border-b-0 hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset",
        active && "bg-muted"
      )}
    >
      <div className="flex min-w-0 items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <span
            className={cn(
              "size-2 shrink-0 rounded-full",
              isUnread ? "bg-primary" : "bg-muted-foreground/30"
            )}
            aria-label={isUnread ? "Unread" : "Read"}
          />
          <span className="truncate text-sm font-semibold">
            {email.from_name}
          </span>
        </div>
        <span className="shrink-0 text-xs text-muted-foreground">
          {formatDateTime(email.received_at, {
            month: "short",
            day: "numeric",
            hour: "numeric",
            minute: "2-digit",
          })}
        </span>
      </div>
      <p className="line-clamp-2 pl-4 text-sm leading-5">{email.subject}</p>
      <div className="flex flex-wrap items-center gap-2 pl-4">
        <Badge variant="outline">{email.tag}</Badge>
        <Badge variant={priorityVariant(email.priority)}>
          {email.priority}
        </Badge>
        {email.escalation ? (
          <Badge variant="destructive">Escalated</Badge>
        ) : null}
      </div>
    </button>
  )
}
