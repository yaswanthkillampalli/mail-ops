export type TicketStatus = "Open" | "In Progress" | "Escalated" | "Resolved"

export type TicketCounts = {
  open: number
  in_progress: number
  escalated: number
  resolved: number
}

export type StaffMember = {
  id: string
  name: string
  specialty: string
  avatar_initials: string
}

export type TicketAssignee = StaffMember & {
  email?: string | null
}

export type BoardTicket = {
  id: string
  email_id: string
  title: string
  tag: string
  priority: string
  status: TicketStatus
  notes?: string | null
  created_at: string
  updated_at: string
  resolved_at?: string | null
  sender_name: string
  sender_email?: string | null
  assignee?: TicketAssignee | null
}

export type TicketsResponse = {
  total: number
  counts: TicketCounts
  columns: Record<TicketStatus, BoardTicket[]>
}

export type TicketPatch = {
  status?: TicketStatus
  assigned_to?: string
}

export type RequestResult<T> =
  { key: string; data: T } | { key: string; error: string } | null

export const ticketColumns: {
  status: TicketStatus
  count: keyof TicketCounts
}[] = [
  { status: "Open", count: "open" },
  { status: "In Progress", count: "in_progress" },
  { status: "Escalated", count: "escalated" },
  { status: "Resolved", count: "resolved" },
]
