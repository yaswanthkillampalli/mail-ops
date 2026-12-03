import type { DragEvent } from "react"
import {
  ArrowLeft,
  ArrowRight,
  Clock3,
  GripVertical,
  Ticket,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import {
  Card,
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
import { Skeleton } from "@/components/ui/skeleton"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import { cn } from "cn"
import { formatDateTime, priorityVariant } from "@/lib/formatters"
import type {
  BoardTicket,
  StaffMember,
  TicketStatus,
} from "@/features/tickets/tickets.types"

type TicketColumnProps = {
  status: TicketStatus
  count: number | "—"
  tickets: BoardTicket[]
  loading: boolean
  error: string | null
  draggedTicketId: string | null
  selectedTicketId: string | null
  dragOver: boolean
  busyTicketId: string | null
  staff: StaffMember[]
  staffLoading: boolean
  previousStatus?: TicketStatus
  nextStatus?: TicketStatus
  onSelectTicket: (ticketId: string) => void
  onDragStart: (event: DragEvent<HTMLDivElement>, ticket: BoardTicket) => void
  onDragEnd: () => void
  onDragEnter: (event: DragEvent<HTMLDivElement>, status: TicketStatus) => void
  onDragOver: (event: DragEvent<HTMLDivElement>, status: TicketStatus) => void
  onDragLeave: (event: DragEvent<HTMLDivElement>, status: TicketStatus) => void
  onDrop: (event: DragEvent<HTMLDivElement>, status: TicketStatus) => void
  onAssign: (ticket: BoardTicket, staffId: string) => void
  onMove: (ticket: BoardTicket, status: TicketStatus) => void
}

const statusDotColor: Record<TicketStatus, string> = {
  Open: "bg-sky-500",
  "In Progress": "bg-amber-500",
  Escalated: "bg-destructive",
  Resolved: "bg-emerald-500",
}

export function TicketColumn({
  status,
  count,
  tickets,
  loading,
  error,
  draggedTicketId,
  selectedTicketId,
  dragOver,
  busyTicketId,
  staff,
  staffLoading,
  previousStatus,
  nextStatus,
  onSelectTicket,
  onDragStart,
  onDragEnd,
  onDragEnter,
  onDragOver,
  onDragLeave,
  onDrop,
  onAssign,
  onMove,
}: TicketColumnProps) {
  return (
    <Card
      className={cn(
        "flex min-h-0 min-w-0 flex-col overflow-hidden shadow-sm transition-colors",
        dragOver && "border-primary/70 bg-primary/5 ring-2 ring-primary/20"
      )}
      aria-label={`${status} tickets`}
      onDragEnter={(event) => onDragEnter(event, status)}
      onDragOver={(event) => onDragOver(event, status)}
      onDragLeave={(event) => onDragLeave(event, status)}
      onDrop={(event) => onDrop(event, status)}
    >
      <CardHeader className="shrink-0 border-b py-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span
              className={cn("size-2 rounded-full", statusDotColor[status])}
              aria-hidden="true"
            />
            <CardTitle className="text-sm font-semibold">{status}</CardTitle>
          </div>
          <Badge variant="secondary">{count}</Badge>
        </div>
        <CardDescription>
          {tickets.length} {tickets.length === 1 ? "ticket" : "tickets"}
        </CardDescription>
      </CardHeader>
      <CardContent className="subtle-scrollbar flex min-h-64 flex-1 flex-col gap-3 overflow-y-auto p-3 lg:min-h-0">
        {loading ? (
          Array.from({ length: 2 }, (_, index) => (
            <Card
              key={`${status}-skeleton-${index}`}
              size="sm"
              className="shadow-none"
            >
              <CardHeader>
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-3 w-1/2" />
              </CardHeader>
              <CardContent className="flex flex-col gap-3">
                <Skeleton className="h-5 w-2/3" />
                <Skeleton className="h-8 w-full" />
              </CardContent>
            </Card>
          ))
        ) : tickets.length ? (
          tickets.map((ticket) => {
            const isSaving = busyTicketId === ticket.id
            const canAssign = ticket.status === "Open"
            const isExpanded = selectedTicketId === ticket.id

            return (
              <Card
                key={ticket.id}
                size="sm"
                draggable={busyTicketId === null}
                aria-describedby="ticket-drag-instructions"
                aria-expanded={isExpanded}
                title={
                  isExpanded
                    ? "Click to collapse or drag to move"
                    : "Click to expand or drag to move"
                }
                onClick={() => onSelectTicket(ticket.id)}
                onDragStart={(event) => onDragStart(event, ticket)}
                onDragEnd={onDragEnd}
                className={cn(
                  "shrink-0 cursor-pointer shadow-none transition-all hover:border-foreground/20 hover:shadow-sm active:cursor-grabbing",
                  isExpanded &&
                    "border-primary/50 ring-2 ring-primary/25 shadow-[0_0_18px_-4px_color-mix(in_oklab,var(--primary)_40%,transparent)]",
                  draggedTicketId === ticket.id && "scale-[0.98] opacity-40"
                )}
              >
                <CardHeader
                  className={cn(
                    "gap-1.5 p-3",
                    isExpanded && "border-b"
                  )}
                >
                  <div className="flex items-start gap-1.5">
                    <GripVertical
                      aria-hidden="true"
                      className="mt-0.5 size-4 shrink-0 cursor-grab text-muted-foreground"
                    />
                    <CardTitle
                      className={cn(
                        "text-sm leading-5",
                        !isExpanded && "line-clamp-2"
                      )}
                    >
                      {ticket.title}
                    </CardTitle>
                  </div>
                  {isExpanded ? (
                    <CardDescription className="truncate text-xs">
                      {ticket.sender_name || "Unknown sender"}
                      {ticket.sender_email ? ` · ${ticket.sender_email}` : ""}
                    </CardDescription>
                  ) : (
                    <div className="flex flex-wrap items-center justify-between gap-1.5 pl-5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant={priorityVariant(ticket.priority)}>
                          {ticket.priority}
                        </Badge>
                        <Badge variant="outline">{ticket.tag}</Badge>
                      </div>
                      {ticket.assignee ? (
                        <Badge
                          variant="secondary"
                          className="text-[11px]"
                          aria-label={`Assigned to ${ticket.assignee.name}`}
                        >
                          {ticket.assignee.avatar_initials}
                        </Badge>
                      ) : null}
                    </div>
                  )}
                </CardHeader>

                {isExpanded ? (
                  <CardContent className="flex flex-col gap-2.5 p-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="outline">{ticket.tag}</Badge>
                      <Badge variant={priorityVariant(ticket.priority)}>
                        {ticket.priority}
                      </Badge>
                      {ticket.assignee ? (
                        <Badge
                          variant="secondary"
                          aria-label={`Assigned to ${ticket.assignee.name}`}
                        >
                          <span className="font-semibold">
                            {ticket.assignee.avatar_initials}
                          </span>
                          {ticket.assignee.name}
                        </Badge>
                      ) : (
                        <Badge variant="outline">Unassigned</Badge>
                      )}
                    </div>

                    {ticket.notes ? (
                      <p className="text-sm leading-5 text-muted-foreground">
                        {ticket.notes}
                      </p>
                    ) : null}

                    <p className="flex items-center gap-1 text-xs text-muted-foreground">
                      <Clock3 aria-hidden="true" className="size-3.5" />
                      Created{" "}
                      {formatDateTime(ticket.created_at, {
                        month: "short",
                        day: "numeric",
                        hour: "numeric",
                        minute: "2-digit",
                      })}
                    </p>

                    {canAssign ? (
                      <div onClick={(event) => event.stopPropagation()}>
                        <Select
                          value={ticket.assignee?.id ?? null}
                          onValueChange={(staffId) => {
                            if (
                              typeof staffId === "string" &&
                              staffId !== ticket.assignee?.id
                            ) {
                              onAssign(ticket, staffId)
                            }
                          }}
                          disabled={
                            isSaving ||
                            busyTicketId !== null ||
                            staffLoading ||
                            staff.length === 0
                          }
                        >
                          <SelectTrigger
                            id={`ticket-assignment-${ticket.id}`}
                            size="sm"
                            className="w-full"
                            aria-label={`Assign staff to ${ticket.title}`}
                          >
                            <SelectValue>
                              {ticket.assignee
                                ? `${ticket.assignee.avatar_initials} ${ticket.assignee.name}`
                                : staffLoading
                                  ? "Loading staff..."
                                  : staff.length
                                    ? "Assign staff member"
                                    : "No active staff"}
                            </SelectValue>
                          </SelectTrigger>
                          <SelectContent>
                            <SelectGroup>
                              {staff.map((member) => (
                                <SelectItem key={member.id} value={member.id}>
                                  <span className="font-medium">
                                    {member.avatar_initials} {member.name}
                                  </span>
                                  <span className="text-muted-foreground">
                                    {member.specialty}
                                  </span>
                                </SelectItem>
                              ))}
                            </SelectGroup>
                          </SelectContent>
                        </Select>
                      </div>
                    ) : null}

                    <Separator />
                    <div
                      className="flex items-center justify-between gap-2"
                      onClick={(event) => event.stopPropagation()}
                    >
                      <Button
                        variant="outline"
                        size="icon-sm"
                        disabled={!previousStatus || busyTicketId !== null}
                        aria-label={
                          previousStatus
                            ? `Move ${ticket.title} to ${previousStatus}`
                            : "No previous status"
                        }
                        onClick={() => {
                          if (previousStatus) onMove(ticket, previousStatus)
                        }}
                      >
                        <ArrowLeft aria-hidden="true" />
                      </Button>
                      <span className="text-xs text-muted-foreground">
                        {isSaving ? "Updating..." : status}
                      </span>
                      <Button
                        variant="outline"
                        size="icon-sm"
                        disabled={!nextStatus || busyTicketId !== null}
                        aria-label={
                          nextStatus
                            ? `Move ${ticket.title} to ${nextStatus}`
                            : "No next status"
                        }
                        onClick={() => {
                          if (nextStatus) onMove(ticket, nextStatus)
                        }}
                      >
                        <ArrowRight aria-hidden="true" />
                      </Button>
                    </div>
                  </CardContent>
                ) : null}
              </Card>
            )
          })
        ) : (
          <Empty className="min-h-48 border-0">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <Ticket aria-hidden="true" />
              </EmptyMedia>
              <EmptyTitle>No tickets</EmptyTitle>
              <EmptyDescription>
                {error
                  ? "Ticket data could not be loaded."
                  : "Tickets in this stage will appear here."}
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        )}
      </CardContent>
    </Card>
  )
}
