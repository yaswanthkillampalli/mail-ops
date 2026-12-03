import { useEffect, useState, type DragEvent } from "react"
import { RefreshCw, Search, TriangleAlert } from "lucide-react"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"
import { Button } from "@/components/ui/button"
import { TicketColumn } from "@/components/tickets/ticket-column"
import {
  ticketColumns,
  type BoardTicket,
  type RequestResult,
  type StaffMember,
  type TicketPatch,
  type TicketStatus,
  type TicketsResponse,
} from "@/features/tickets/tickets.types"
import { apiUrl, getErrorMessage, getJson } from "@/lib/api"
import { notify } from "@/lib/notifications"

function TicketsBoard() {
  const [search, setSearch] = useState("")
  const [debouncedSearch, setDebouncedSearch] = useState("")
  const [ticketReload, setTicketReload] = useState(0)
  const [staffReload, setStaffReload] = useState(0)
  const [ticketResult, setTicketResult] =
    useState<RequestResult<TicketsResponse>>(null)
  const [staffResult, setStaffResult] =
    useState<RequestResult<StaffMember[]>>(null)
  const [busyTicketId, setBusyTicketId] = useState<string | null>(null)
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null)
  const [draggedTicket, setDraggedTicket] = useState<{
    id: string
    status: TicketStatus
  } | null>(null)
  const [dragOverStatus, setDragOverStatus] = useState<TicketStatus | null>(
    null
  )

  useEffect(() => {
    const timer = window.setTimeout(
      () => setDebouncedSearch(search.trim()),
      250
    )
    return () => window.clearTimeout(timer)
  }, [search])

  const params = new URLSearchParams({ search: debouncedSearch })
  const query = params.toString()
  const ticketRequestKey = `${query}:${ticketReload}`
  const ticketsUrl = `/tickets?${query}`

  useEffect(() => {
    const controller = new AbortController()
    getJson<TicketsResponse>(ticketsUrl, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) {
          setTicketResult({ key: ticketRequestKey, data })
        }
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setTicketResult({
            key: ticketRequestKey,
            error: getErrorMessage(error),
          })
        }
      })
    return () => controller.abort()
  }, [ticketRequestKey, ticketsUrl])

  const currentTicketResult =
    ticketResult?.key === ticketRequestKey ? ticketResult : null
  const ticketData =
    currentTicketResult && "data" in currentTicketResult
      ? currentTicketResult.data
      : null
  const ticketError =
    currentTicketResult && "error" in currentTicketResult
      ? currentTicketResult.error
      : null
  const ticketLoading = currentTicketResult === null

  const staffRequestKey = String(staffReload)
  useEffect(() => {
    const controller = new AbortController()
    getJson<StaffMember[]>("/staff", controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) {
          setStaffResult({ key: staffRequestKey, data })
        }
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setStaffResult({
            key: staffRequestKey,
            error: getErrorMessage(error),
          })
        }
      })
    return () => controller.abort()
  }, [staffRequestKey])

  const currentStaffResult =
    staffResult?.key === staffRequestKey ? staffResult : null
  const staff =
    currentStaffResult && "data" in currentStaffResult
      ? currentStaffResult.data
      : []
  const staffError =
    currentStaffResult && "error" in currentStaffResult
      ? currentStaffResult.error
      : null
  const staffLoading = currentStaffResult === null

  async function updateTicket(
    ticketId: string,
    patch: TicketPatch,
    successMessage: string
  ) {
    setBusyTicketId(ticketId)

    try {
      const response = await fetch(
        apiUrl(`/tickets/${encodeURIComponent(ticketId)}`),
        {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      })
      if (!response.ok) {
        throw new Error(
          `Request failed (${response.status} ${response.statusText})`
        )
      }

      notify.success(successMessage)
      setTicketReload((current) => current + 1)
    } catch (error) {
      notify.error("Ticket update failed", getErrorMessage(error))
    } finally {
      setBusyTicketId(null)
    }
  }

  function moveTicket(ticket: BoardTicket, targetStatus: TicketStatus) {
    void updateTicket(
      ticket.id,
      { status: targetStatus },
      `Ticket moved to ${targetStatus}.`
    )
  }

  function handleDragStart(
    event: DragEvent<HTMLDivElement>,
    ticket: BoardTicket
  ) {
    event.dataTransfer.effectAllowed = "move"
    event.dataTransfer.setData("text/plain", ticket.id)
    setDraggedTicket({ id: ticket.id, status: ticket.status })
    setDragOverStatus(null)
  }

  function handleDragOver(
    event: DragEvent<HTMLDivElement>,
    targetStatus: TicketStatus
  ) {
    event.preventDefault()
    event.dataTransfer.dropEffect = "move"
    setDragOverStatus(
      draggedTicket?.status === targetStatus ? null : targetStatus
    )
  }

  function handleDragLeave(
    event: DragEvent<HTMLDivElement>,
    targetStatus: TicketStatus
  ) {
    if (
      event.relatedTarget instanceof Node &&
      event.currentTarget.contains(event.relatedTarget)
    ) {
      return
    }
    setDragOverStatus((current) => (current === targetStatus ? null : current))
  }

  function handleDrop(
    event: DragEvent<HTMLDivElement>,
    targetStatus: TicketStatus
  ) {
    event.preventDefault()
    const ticketId =
      event.dataTransfer.getData("text/plain") || draggedTicket?.id
    const ticket = ticketData
      ? Object.values(ticketData.columns)
          .flat()
          .find((item) => item.id === ticketId)
      : undefined

    if (ticket && ticket.status !== targetStatus) {
      moveTicket(ticket, targetStatus)
    }

    setDraggedTicket(null)
    setDragOverStatus(null)
  }

  function handleDragEnd() {
    setDraggedTicket(null)
    setDragOverStatus(null)
  }

  function assignTicket(ticket: BoardTicket, staffId: string) {
    const selectedStaff = staff.find((member) => member.id === staffId)
    if (!selectedStaff) {
      return
    }
    void updateTicket(
      ticket.id,
      { assigned_to: selectedStaff.id },
      `${selectedStaff.name} assigned to ticket.`
    )
  }

  function refreshBoard() {
    setTicketReload((current) => current + 1)
    setStaffReload((current) => current + 1)
  }

  return (
    <main className="mx-auto flex w-full min-w-0 max-w-[1800px] flex-col gap-4 px-4 py-5 md:px-8 lg:h-[calc(100svh-4rem)] lg:overflow-hidden lg:py-5">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <div
          className="flex flex-wrap items-center gap-2"
          aria-label="Ticket counts by status"
        >
          {ticketColumns.map((column) => (
            <Badge key={column.status} variant="outline" className="gap-1.5">
              {column.status}
              <span className="font-semibold">
                {ticketData?.counts[column.count] ?? (ticketLoading ? "—" : 0)}
              </span>
            </Badge>
          ))}
          <Badge variant="secondary">
            {ticketData?.total ?? (ticketLoading ? "—" : 0)} total
          </Badge>
        </div>

        <div className="flex w-full items-center gap-2 sm:w-auto">
          <InputGroup className="w-full sm:w-64">
            <InputGroupInput
              id="ticket-search"
              placeholder="Search title, sender, or assignee"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Search tickets"
            />
            <InputGroupAddon>
              <Search aria-hidden="true" />
            </InputGroupAddon>
          </InputGroup>
          <Button
            variant="outline"
            size="sm"
            onClick={refreshBoard}
            disabled={ticketLoading || staffLoading}
            className="shrink-0"
          >
            <RefreshCw data-icon="inline-start" />
            Refresh
          </Button>
        </div>
      </div>

      <p id="ticket-drag-instructions" className="sr-only">
        Drag ticket cards between stages or use the arrow controls. Assign open
        work to active staff.
      </p>

      {staffError ? (
        <Alert variant="destructive" className="shrink-0">
          <TriangleAlert aria-hidden="true" />
          <AlertTitle>Unable to load active staff</AlertTitle>
          <AlertDescription className="flex flex-col items-start gap-3">
            {staffError}
            <Button
              variant="outline"
              size="sm"
              onClick={() => setStaffReload((current) => current + 1)}
            >
              Try again
            </Button>
          </AlertDescription>
        </Alert>
      ) : null}

      {ticketError ? (
        <Alert variant="destructive" className="shrink-0">
          <TriangleAlert aria-hidden="true" />
          <AlertTitle>Unable to load tickets</AlertTitle>
          <AlertDescription className="flex flex-col items-start gap-3">
            {ticketError}
            <Button
              variant="outline"
              size="sm"
              onClick={() => setTicketReload((current) => current + 1)}
            >
              Try again
            </Button>
          </AlertDescription>
        </Alert>
      ) : null}

      <section
        aria-label="Ticket kanban board"
        className="subtle-scrollbar min-h-0 min-w-0 flex-1 overflow-x-auto pb-1"
        aria-busy={ticketLoading}
      >
        <div className="grid h-full min-w-[880px] grid-cols-4 gap-4">
          {ticketColumns.map((column, columnIndex) => {
            const tickets = ticketData?.columns[column.status] ?? []
            return (
              <TicketColumn
                key={column.status}
                status={column.status}
                count={
                  ticketData?.counts[column.count] ?? (ticketLoading ? "—" : 0)
                }
                tickets={tickets}
                loading={ticketLoading}
                error={ticketError}
                draggedTicketId={draggedTicket?.id ?? null}
                selectedTicketId={selectedTicketId}
                dragOver={dragOverStatus === column.status}
                busyTicketId={busyTicketId}
                staff={staff}
                staffLoading={staffLoading}
                previousStatus={ticketColumns[columnIndex - 1]?.status}
                nextStatus={ticketColumns[columnIndex + 1]?.status}
                onSelectTicket={(ticketId) =>
                  setSelectedTicketId((current) =>
                    current === ticketId ? null : ticketId
                  )
                }
                onDragStart={handleDragStart}
                onDragEnd={handleDragEnd}
                onDragEnter={handleDragOver}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onAssign={assignTicket}
                onMove={moveTicket}
              />
            )
          })}
        </div>
      </section>
    </main>
  )
}

export default TicketsBoard
