import { TriangleAlert } from "lucide-react"

import { DashboardMetricCard } from "@/components/dashboard/dashboard-metric-card"
import { DashboardLoading } from "@/components/dashboard/dashboard-loading"
import { PendingTicketsCard } from "@/components/dashboard/pending-tickets-card"
import { RecentEmailsCard } from "@/components/dashboard/recent-emails-card"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { dashboardMetrics } from "@/features/dashboard/dashboard-metrics"
import type { DashboardOverview } from "@/features/dashboard/dashboard.types"

type DashboardPageProps = {
  overview: DashboardOverview | null
  isLoading: boolean
  error: string | null
  onRefresh: () => void
}

export default function DashboardPage({
  overview,
  isLoading,
  error,
  onRefresh,
}: DashboardPageProps) {
  return (
    <main className="mx-auto flex w-full max-w-[1600px] flex-col gap-8 px-4 py-7 md:px-8 md:py-9">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-2 text-sm font-medium text-muted-foreground">
            Your workspace
          </p>
          <h1 className="text-4xl font-semibold tracking-tight">Dashboard</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            A clear view of your support inbox and ticket queue.
          </p>
        </div>
        {overview ? (
          <Badge variant="outline" className="gap-1.5 px-2.5 py-1">
            <span
              className="size-1.5 rounded-full bg-primary"
              aria-hidden="true"
            />
            Connected
          </Badge>
        ) : null}
      </div>

      {error ? (
        <Alert
          variant="destructive"
          className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
        >
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <TriangleAlert aria-hidden="true" />
            <div>
              <AlertTitle>Dashboard data is unavailable</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </div>
          </div>
          <Button variant="outline" size="sm" onClick={onRefresh}>
            Try again
          </Button>
        </Alert>
      ) : null}

      {isLoading && !overview ? (
        <DashboardLoading />
      ) : overview ? (
        <>
          <section
            aria-label="Dashboard metrics"
            className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
          >
            {dashboardMetrics.map((metric) => (
              <DashboardMetricCard
                key={metric.key}
                metric={metric}
                value={overview.stats[metric.key]}
                id={
                  metric.key === "critical_alerts"
                    ? "critical-alerts"
                    : undefined
                }
              />
            ))}
          </section>

          <div className="grid gap-5 xl:grid-cols-[minmax(0,1.4fr)_minmax(360px,0.8fr)]">
            <RecentEmailsCard emails={overview.recent_emails} />
            <PendingTicketsCard tickets={overview.pending_tickets} />
          </div>
        </>
      ) : !isLoading && !error ? (
        <p className="text-sm text-muted-foreground">
          Dashboard data is unavailable.
        </p>
      ) : null}
    </main>
  )
}
