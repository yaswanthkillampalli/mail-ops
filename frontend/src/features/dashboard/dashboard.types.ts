export type DashboardEmail = {
  id: string
  from_name: string
  from_email: string
  subject: string
  received_at: string
  status: string
  tag: string
  priority: string | null
  escalation: boolean
}

export type PendingTicket = {
  id: string
  email_id: string
  title: string
  tag: string
  priority: string
  status: string
  created_at: string
  assigned_to: string | null
}

export type DashboardOverview = {
  stats: {
    unread_emails: number
    open_tickets: number
    critical_alerts: number
    resolved_today: number
  }
  recent_emails: DashboardEmail[]
  pending_tickets: PendingTicket[]
}
