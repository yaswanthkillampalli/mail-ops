import type { LucideIcon } from "lucide-react"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"

export type DashboardMetric = {
  label: string
  description: string
  icon: LucideIcon
}

export function DashboardMetricCard({
  metric,
  value,
  loading = false,
  id,
}: {
  metric: DashboardMetric
  value?: number
  loading?: boolean
  id?: string
}) {
  const Icon = metric.icon

  return (
    <Card id={id} className="gap-4 py-5 shadow-sm">
      <CardHeader className="grid grid-cols-[1fr_auto] items-start gap-0">
        <CardTitle className="text-base font-medium text-muted-foreground">
          {metric.label}
        </CardTitle>
        <div className="grid size-9 place-items-center rounded-lg bg-muted text-muted-foreground">
          <Icon aria-hidden="true" />
        </div>
      </CardHeader>
      <CardContent className="flex items-end justify-between gap-3">
        <div>
          {loading ? (
            <Skeleton className="h-9 w-16" />
          ) : (
            <p className="text-4xl font-semibold tracking-tight tabular-nums">
              {value ?? "—"}
            </p>
          )}
          <p className="mt-1 text-sm text-muted-foreground">
            {metric.description}
          </p>
        </div>
      </CardContent>
    </Card>
  )
}
