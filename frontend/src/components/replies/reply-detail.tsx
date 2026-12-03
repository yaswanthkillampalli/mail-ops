import { Clock3, Mail } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import {
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { formatDateTime } from "@/lib/formatters"
import type { ReplyRecord } from "@/features/replies/replies.types"

export function ReplyDetail({ reply }: { reply: ReplyRecord }) {
  const originalEmail = reply.original_email
  const recipient =
    reply.recipient_name && reply.recipient_email
      ? `${reply.recipient_name} <${reply.recipient_email}>`
      : reply.recipient_name || reply.recipient_email

  return (
    <>
      <CardHeader className="shrink-0 gap-4 border-b">
        <div className="flex min-w-0 items-start gap-3">
          <div className="grid size-10 shrink-0 place-items-center rounded-full bg-muted text-muted-foreground">
            <Mail aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <CardTitle className="text-xl leading-7">
              {reply.reply_subject || "Sent reply"}
            </CardTitle>
            <CardDescription className="mt-1">
              {reply.was_ai_suggestion
                ? "AI-assisted response"
                : "Manually written response"}
            </CardDescription>
          </div>
          <Badge variant={reply.was_ai_suggestion ? "secondary" : "outline"}>
            {reply.was_ai_suggestion ? "AI suggested" : "Manual"}
          </Badge>
        </div>
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Clock3 aria-hidden="true" />
          Sent{" "}
          {formatDateTime(reply.sent_at, {
            month: "short",
            day: "numeric",
            year: "numeric",
            hour: "numeric",
            minute: "2-digit",
          })}
        </div>
      </CardHeader>
      <CardContent className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto py-6">
        <section
          aria-label="Sent to"
          className="rounded-lg border bg-muted/20 p-4"
        >
          <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            Sent to
          </p>
          <p className="mt-2 text-sm font-medium break-words">
            {recipient || "Recipient unavailable"}
          </p>
        </section>

        <section aria-label="Reply message" className="flex flex-col gap-3">
          <h2 className="text-sm font-semibold">Reply</h2>
          <div className="text-sm leading-7 break-words whitespace-pre-wrap">
            {reply.reply_body || "This reply has no message content."}
          </div>
        </section>

        <Separator />

        <section
          aria-label="Original email preview"
          className="flex flex-col gap-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              Original email
            </h2>
            {originalEmail?.received_at ? (
              <span className="text-xs text-muted-foreground">
                Received{" "}
                {formatDateTime(originalEmail.received_at, {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                  hour: "numeric",
                  minute: "2-digit",
                })}
              </span>
            ) : null}
          </div>
          {originalEmail ? (
            <div className="rounded-lg border bg-muted/20 p-4">
              <p className="text-sm font-medium break-words">
                {originalEmail.subject || "Subject unavailable"}
              </p>
              <p className="mt-1 text-xs break-words text-muted-foreground">
                {[originalEmail.from_name, originalEmail.from_email]
                  .filter(Boolean)
                  .join(" · ") || "Sender unavailable"}
              </p>
              <Separator className="my-4" />
              <p className="line-clamp-6 text-sm leading-6 break-words whitespace-pre-wrap text-muted-foreground">
                {originalEmail.body_text || "Original message unavailable."}
              </p>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              Original email details are unavailable.
            </p>
          )}
        </section>
      </CardContent>
    </>
  )
}
