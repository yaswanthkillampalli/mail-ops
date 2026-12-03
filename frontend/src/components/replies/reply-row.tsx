import { PenLine, Sparkles } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { cn } from "cn"
import { formatDateTime } from "@/lib/formatters"
import type { ReplyRecord } from "@/features/replies/replies.types"

export function ReplyRow({
  reply,
  active,
  onSelect,
}: {
  reply: ReplyRecord
  active: boolean
  onSelect: () => void
}) {
  const sender =
    reply.original_email?.from_name ||
    reply.original_email?.from_email ||
    "Unknown sender"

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
        <span className="truncate text-sm font-semibold">{sender}</span>
        <span className="shrink-0 text-xs text-muted-foreground">
          {formatDateTime(reply.sent_at, {
            month: "short",
            day: "numeric",
            year: "numeric",
            hour: "numeric",
            minute: "2-digit",
          })}
        </span>
      </div>
      <p className="line-clamp-2 text-sm leading-5">
        {reply.reply_subject || "Reply"}
      </p>
      <p className="truncate text-xs text-muted-foreground">
        Original: {reply.original_email?.subject || "Subject unavailable"}
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant={reply.was_ai_suggestion ? "secondary" : "outline"}>
          {reply.was_ai_suggestion ? (
            <Sparkles data-icon="inline-start" />
          ) : (
            <PenLine data-icon="inline-start" />
          )}
          {reply.was_ai_suggestion ? "AI suggested" : "Manual"}
        </Badge>
      </div>
    </button>
  )
}
