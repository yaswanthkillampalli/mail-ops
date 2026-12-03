import { CircleCheck, Clock3, Ticket } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { Separator } from "@/components/ui/separator"
import { formatDateTime, priorityVariant } from "@/lib/formatters"
import type { PendingTicket } from "@/features/dashboard/dashboard.types"

export function PendingTicketsCard({ tickets }: { tickets: PendingTicket[] }) {
  return (
    <Card id="pending-tickets" className="shadow-sm">
      <CardHeader className="border-b">
        <CardTitle className="text-lg">Pending tickets</CardTitle>
        <CardDescription>
          Issues that need a response or resolution.
        </CardDescription>
        <CardAction>
          <Badge variant="secondary">{tickets.length} total</Badge>
        </CardAction>
      </CardHeader>
      {tickets.length ? (
        <CardContent className="flex flex-col gap-4">
          {tickets.map((ticket, index) => (
            <div key={ticket.id}>
              <div className="flex items-start gap-3">
                <div className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground">
                  <Ticket aria-hidden="true" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 text-base leading-6 font-medium">
                    {ticket.title}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <Badge variant="outline">{ticket.tag}</Badge>
                    <Badge variant={priorityVariant(ticket.priority)}>
                      {ticket.priority}
                    </Badge>
                    <span className="text-sm text-muted-foreground">
                      {ticket.status}
                    </span>
                  </div>
                  <p className="mt-2 flex items-center gap-1 text-sm text-muted-foreground">
                    <Clock3 aria-hidden="true" />
                    Created{" "}
                    {formatDateTime(ticket.created_at, {
                      month: "short",
                      day: "numeric",
                      hour: "numeric",
                      minute: "2-digit",
                    })}
                  </p>
                </div>
              </div>
              {index < tickets.length - 1 ? (
                <Separator className="mt-4" />
              ) : null}
            </div>
          ))}
        </CardContent>
      ) : (
        <Empty className="min-h-56 border-0">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <CircleCheck aria-hidden="true" />
            </EmptyMedia>
            <EmptyTitle>All caught up</EmptyTitle>
            <EmptyDescription>
              There are no pending tickets right now.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      )}
    </Card>
  )
}
