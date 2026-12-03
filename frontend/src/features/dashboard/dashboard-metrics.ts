import { CircleCheck, MailOpen, Ticket, TriangleAlert } from "lucide-react"

import type { DashboardMetric } from "@/components/dashboard/dashboard-metric-card"
import type { DashboardOverview } from "@/features/dashboard/dashboard.types"

export const dashboardMetrics: (DashboardMetric & {
  key: keyof DashboardOverview["stats"]
})[] = [
  {
    key: "unread_emails",
    label: "Unread emails",
    description: "Messages awaiting review",
    icon: MailOpen,
  },
  {
    key: "open_tickets",
    label: "Open tickets",
    description: "Tickets still in progress",
    icon: Ticket,
  },
  {
    key: "critical_alerts",
    label: "Critical alerts",
    description: "Items needing attention",
    icon: TriangleAlert,
  },
  {
    key: "resolved_today",
    label: "Resolved today",
    description: "Tickets closed today",
    icon: CircleCheck,
  },
]
