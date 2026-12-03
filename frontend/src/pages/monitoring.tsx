import {
  Activity,
  BrainCircuit,
  Mail,
  RefreshCw,
  TriangleAlert,
  Workflow,
  Zap,
  type LucideIcon,
} from "lucide-react"
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Label,
  LabelList,
  Pie,
  PieChart,
  XAxis,
  YAxis,
} from "recharts"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"
import { Skeleton } from "@/components/ui/skeleton"
import { Button } from "@/components/ui/button"
import { useMonitoringStats } from "@/hooks/use-monitoring-stats"
import type {
  DistributionItem,
  MonitoringKpi,
} from "@/features/monitoring/monitoring.types"

const chartConfig = {
  count: { label: "Emails" },
} satisfies ChartConfig

const chartColors = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
]

function formatProcessedAt(value: string | null) {
  if (!value) {
    return { date: "—", time: "No processing timestamp available" }
  }

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return { date: "—", time: "Processing timestamp unavailable" }
  }

  return {
    date: new Intl.DateTimeFormat("en", {
      month: "short",
      day: "numeric",
      year: "numeric",
    }).format(date),
    time: new Intl.DateTimeFormat("en", {
      hour: "numeric",
      minute: "2-digit",
    }).format(date),
  }
}

function formatConfidence(value: number) {
  const percentage = value <= 1 ? value * 100 : value
  return `${Math.round(percentage)}%`
}

function formatPercent(value: number) {
  return `${Number.isInteger(value) ? value : value.toFixed(1)}%`
}

function parseTokenBreakdown(value: string) {
  const parts = value.match(/(\d[\d,]*)\s*\/\s*(\d[\d,]*)/)
  if (!parts) {
    return null
  }

  return {
    prompt: Number(parts[1].replace(/,/g, "")),
    completion: Number(parts[2].replace(/,/g, "")),
  }
}

function KpiCard({ kpi }: { kpi: MonitoringKpi }) {
  const Icon = kpi.icon

  return (
    <Card className="gap-4 shadow-sm">
      <CardHeader className="flex flex-row items-start justify-between gap-3">
        <div className="min-w-0">
          <CardDescription className="text-sm">{kpi.label}</CardDescription>
          {typeof kpi.value === "number" ? (
            <CardTitle className="mt-2 text-3xl tabular-nums">
              {kpi.value.toLocaleString()}
            </CardTitle>
          ) : (
            <CardTitle className="mt-2 text-2xl">{kpi.value}</CardTitle>
          )}
        </div>
        <div className="grid size-10 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground">
          <Icon aria-hidden="true" />
        </div>
      </CardHeader>
      <CardContent className="text-sm text-muted-foreground">
        {kpi.description}
      </CardContent>
    </Card>
  )
}

function KpiSkeleton() {
  return (
    <Card className="gap-4 shadow-sm">
      <CardHeader className="flex flex-row items-start justify-between gap-3">
        <div className="flex flex-col gap-3">
          <Skeleton className="h-4 w-36" />
          <Skeleton className="h-8 w-24" />
        </div>
        <Skeleton className="size-10 rounded-lg" />
      </CardHeader>
      <CardContent>
        <Skeleton className="h-4 w-40" />
      </CardContent>
    </Card>
  )
}

function colorForDistribution(label: string, index: number, kind: string) {
  const normalized = label.toLowerCase()

  if (kind === "priority") {
    if (normalized === "critical") return "var(--chart-5)"
    if (normalized === "high") return "var(--chart-3)"
    if (normalized === "medium") return "var(--chart-2)"
    if (normalized === "low") return "var(--chart-1)"
  }

  if (kind === "sentiment") {
    if (/frustrat|negative|angry|sad/.test(normalized)) {
      return "var(--chart-5)"
    }
    if (/neutral/.test(normalized)) return "var(--chart-3)"
    if (/positive|satisfied|happy/.test(normalized)) {
      return "var(--chart-2)"
    }
  }

  if (kind === "confidence") {
    if (normalized.startsWith("high")) return "var(--chart-2)"
    if (normalized.startsWith("medium")) return "var(--chart-3)"
    if (normalized.startsWith("low")) return "var(--chart-5)"
  }

  return chartColors[index % chartColors.length]
}

function DistributionChart({
  title,
  description,
  items,
  kind,
}: {
  title: string
  description: string
  items: DistributionItem[]
  kind: "tag" | "priority" | "sentiment" | "confidence"
}) {
  const data = items.map((item, index) => ({
    ...item,
    fill: colorForDistribution(item.label, index, kind),
  }))
  const total = data.reduce((sum, item) => sum + item.count, 0)

  return (
    <Card className="min-w-0 shadow-sm">
      <CardHeader>
        <CardTitle className="text-lg">{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        {kind === "tag" ? (
          <div className="grid items-center gap-5 sm:grid-cols-[minmax(180px,0.9fr)_minmax(0,1.1fr)]">
            <div className="relative mx-auto w-full max-w-[280px]">
              <ChartContainer
                config={chartConfig}
                className="h-[240px] w-full"
                aria-label="Donut chart showing email counts by tag"
              >
                <PieChart accessibilityLayer>
                  <ChartTooltip
                    content={<ChartTooltipContent nameKey="label" hideLabel />}
                  />
                  <Pie
                    data={data}
                    dataKey="count"
                    nameKey="label"
                    innerRadius={66}
                    outerRadius={94}
                    paddingAngle={3}
                    strokeWidth={0}
                  >
                    {data.map((item) => (
                      <Cell key={item.label} fill={item.fill} />
                    ))}
                    <Label
                      content={({ viewBox }) => {
                        if (
                          viewBox &&
                          "cx" in viewBox &&
                          "cy" in viewBox &&
                          typeof viewBox.cx === "number" &&
                          typeof viewBox.cy === "number"
                        ) {
                          return (
                            <text
                              x={viewBox.cx}
                              y={viewBox.cy}
                              textAnchor="middle"
                              dominantBaseline="middle"
                            >
                              <tspan className="fill-foreground text-3xl font-semibold">
                                {total.toLocaleString()}
                              </tspan>
                              <tspan
                                x={viewBox.cx}
                                dy="1.6em"
                                className="fill-muted-foreground text-xs"
                              >
                                emails
                              </tspan>
                            </text>
                          )
                        }
                        return null
                      }}
                    />
                  </Pie>
                </PieChart>
              </ChartContainer>
            </div>
            <ul
              className="flex flex-col gap-3"
              aria-label="Email tag distribution"
            >
              {data.map((item) => {
                const percentage =
                  total > 0 ? Math.round((item.count / total) * 100) : 0
                return (
                  <li
                    key={item.label}
                    className="flex items-center justify-between gap-3"
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <span
                        className="size-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: item.fill }}
                        aria-hidden="true"
                      />
                      <span className="truncate text-sm">{item.label}</span>
                    </span>
                    <span className="shrink-0 text-sm text-muted-foreground tabular-nums">
                      {item.count}{" "}
                      <span className="text-xs">({percentage}%)</span>
                    </span>
                  </li>
                )
              })}
            </ul>
          </div>
        ) : (
          <>
            <ChartContainer
              config={chartConfig}
              className="h-[260px] w-full"
              aria-label={`${title} horizontal bar chart`}
            >
              <BarChart
                accessibilityLayer
                data={data}
                layout="vertical"
                margin={{ top: 4, right: 24, bottom: 4, left: 4 }}
              >
                <CartesianGrid horizontal={false} />
                <XAxis
                  type="number"
                  allowDecimals={false}
                  domain={[0, "dataMax + 1"]}
                  hide
                />
                <YAxis
                  type="category"
                  dataKey="label"
                  tickLine={false}
                  axisLine={false}
                  width={92}
                  tick={{ fontSize: 12 }}
                />
                <ChartTooltip
                  cursor={false}
                  content={<ChartTooltipContent nameKey="label" hideLabel />}
                />
                <Bar dataKey="count" radius={[0, 6, 6, 0]} maxBarSize={34}>
                  {data.map((item) => (
                    <Cell key={item.label} fill={item.fill} />
                  ))}
                  <LabelList
                    dataKey="count"
                    position="right"
                    className="fill-foreground"
                    fontSize={12}
                    fontWeight={600}
                  />
                </Bar>
              </BarChart>
            </ChartContainer>
            {kind === "confidence" ? (
              <ul
                className="mt-4 grid gap-2 sm:grid-cols-3"
                aria-label="Classifier confidence counts"
              >
                {data.map((item) => (
                  <li
                    key={item.label}
                    className="flex items-center justify-between gap-2 rounded-md bg-muted/50 px-3 py-2 text-xs"
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <span
                        className="size-2 shrink-0 rounded-full"
                        style={{ backgroundColor: item.fill }}
                        aria-hidden="true"
                      />
                      <span className="truncate">{item.label}</span>
                    </span>
                    <span className="font-semibold tabular-nums">
                      {item.count.toLocaleString()}
                    </span>
                  </li>
                ))}
              </ul>
            ) : null}
          </>
        )}
      </CardContent>
    </Card>
  )
}

function PipelineCard({
  title,
  badge,
  icon: Icon,
  accent,
  models,
  runtime,
  totalRuns,
  metrics,
  tasks,
}: {
  title: string
  badge: string
  icon: LucideIcon
  accent: string
  models: { label: string; model: string }[]
  runtime: string
  totalRuns: string
  metrics: { label: string; value: string }[]
  tasks: string[]
}) {
  return (
    <Card className="shadow-sm">
      <CardHeader className="gap-4 border-b sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <div
            className="grid size-11 shrink-0 place-items-center rounded-xl bg-muted"
            style={{ color: accent }}
          >
            <Icon aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <CardTitle className="text-lg">{title}</CardTitle>
            <CardDescription className="mt-1">{badge}</CardDescription>
          </div>
        </div>
        <Badge variant="outline">{totalRuns}</Badge>
      </CardHeader>
      <CardContent className="flex flex-col gap-5 pt-5">
        <div className="grid gap-3">
          {models.map(({ label, model }) => (
            <div className="grid gap-1" key={label}>
              <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                {label}
              </p>
              <p className="font-mono text-sm break-all">{model}</p>
            </div>
          ))}
        </div>
        <div className="grid gap-1">
          <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
            Runtime
          </p>
          <p className="text-sm">{runtime}</p>
        </div>
        <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
          {metrics.map((metric) => (
            <div className="grid gap-1" key={metric.label}>
              <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                {metric.label}
              </p>
              <p className="text-sm font-semibold tabular-nums">
                {metric.value}
              </p>
            </div>
          ))}
        </div>
        {tasks.length ? (
          <div className="grid gap-2">
            <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
              Tasks
            </p>
            <div className="flex flex-wrap gap-2">
              {tasks.map((task) => (
                <Badge key={task} variant="secondary">
                  {task}
                </Badge>
              ))}
            </div>
          </div>
        ) : null}
      </CardContent>
    </Card>
  )
}

export default function Monitoring() {
  const { stats, error, isLoading, refresh: loadStats } = useMonitoringStats()

  const processedAt = stats
    ? formatProcessedAt(stats.kpis.last_processed_at)
    : null
  const groqStage = stats?.pipeline_stages.find((stage) =>
    stage.name.toLowerCase().includes("groq")
  )
  const classifierStage = stats?.pipeline_stages.find((stage) =>
    stage.name.toLowerCase().includes("deberta")
  )
  const staffMatcherStage = stats?.pipeline_stages.find((stage) =>
    stage.name.toLowerCase().includes("minilm")
  )
  const groqTokenBreakdown = groqStage
    ? parseTokenBreakdown(groqStage.metric_value)
    : null
  const kpis: MonitoringKpi[] = stats
    ? [
        {
          label: "Total Emails Processed",
          value: stats.kpis.total_emails_processed,
          description: "Emails analyzed by the triage pipeline",
          icon: Mail,
        },
        {
          label: "Groq Summaries",
          value: stats.kpis.groq_summaries_generated,
          description: `${groqStage?.model ?? "Groq"} · ${stats.kpis.groq_fallback_count} fallbacks`,
          icon: Zap,
        },
        {
          label: "Groq Token Usage & Speed",
          value: `${stats.kpis.total_groq_tokens.toLocaleString()} tokens`,
          description: `Average API response time · ${stats.kpis.avg_groq_latency_ms.toLocaleString()} ms`,
          icon: Activity,
        },
        {
          label: "Avg Classifier Confidence & Last Processed",
          value: formatConfidence(stats.kpis.avg_classifier_confidence),
          description: processedAt
            ? `Last processed ${processedAt.date} · ${processedAt.time}`
            : "Processing timestamp unavailable",
          icon: BrainCircuit,
        },
      ]
    : []

  return (
    <main className="mx-auto flex w-full max-w-[1600px] flex-col gap-7 px-4 py-7 md:px-8 md:py-9">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-2 text-sm font-medium text-muted-foreground">
            Your workspace
          </p>
          <h1 className="text-4xl font-semibold tracking-tight">Monitoring</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Classification activity, model usage, and email signal breakdowns.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => void loadStats()}
          disabled={isLoading}
        >
          <RefreshCw
            data-icon="inline-start"
            className={isLoading ? "animate-spin" : undefined}
          />
          Refresh
        </Button>
      </div>

      {error ? (
        <Alert
          variant="destructive"
          className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
        >
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <TriangleAlert aria-hidden="true" />
            <div>
              <AlertTitle>Monitoring data is unavailable</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </div>
          </div>
          {!stats ? (
            <Button
              variant="outline"
              size="sm"
              onClick={() => void loadStats()}
              disabled={isLoading}
            >
              Try again
            </Button>
          ) : null}
        </Alert>
      ) : null}

      <section
        aria-label="Monitoring key performance indicators"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        {stats
          ? kpis.map((kpi) => <KpiCard key={kpi.label} kpi={kpi} />)
          : Array.from({ length: 4 }, (_, index) => (
              <KpiSkeleton key={index} />
            ))}
      </section>

      {stats ? (
        <>
          <section
            aria-label="Email distributions"
            className="grid gap-5 xl:grid-cols-2"
          >
            <DistributionChart
              title="Email tags"
              description="Processed emails by support category"
              items={stats.tag_distribution}
              kind="tag"
            />
            <DistributionChart
              title="Priority distribution"
              description="How incoming work is prioritized"
              items={stats.priority_distribution}
              kind="priority"
            />
            <DistributionChart
              title="Sentiment distribution"
              description="Detected tone across processed emails"
              items={stats.sentiment_distribution}
              kind="sentiment"
            />
            <DistributionChart
              title="Classifier confidence"
              description="High >= 0.85 · Medium 0.60–0.84 · Low < 0.60; low scores need manual review."
              items={stats.confidence_buckets}
              kind="confidence"
            />
          </section>

          <section
            aria-label="Escalation and staff routing rates"
            className="grid gap-4 sm:grid-cols-2"
          >
            <KpiCard
              kpi={{
                label: "Escalation Rate",
                value: formatPercent(stats.kpis.escalation_rate_pct),
                description: "Share of analyzed emails flagged for escalation",
                icon: TriangleAlert,
              }}
            />
            <KpiCard
              kpi={{
                label: "Staff Auto-Match Rate",
                value: formatPercent(stats.kpis.staff_match_rate_pct),
                description: "Emails automatically matched to a staff member",
                icon: Workflow,
              }}
            />
          </section>

          <section className="flex flex-col gap-4">
            <div>
              <h2 className="text-xl font-semibold tracking-tight">
                AI pipeline
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Cloud summarization and local classification and routing.
              </p>
            </div>
            <div className="grid gap-5 lg:grid-cols-2">
              <PipelineCard
                title="Groq Cloud LLM"
                badge={groqStage?.badge ?? "Summarization"}
                icon={Zap}
                accent="var(--chart-1)"
                models={[
                  {
                    label: "Model",
                    model: groqStage?.model ?? "—",
                  },
                ]}
                runtime={groqStage?.runtime ?? "—"}
                totalRuns={
                  groqStage
                    ? `${groqStage.total_runs.toLocaleString()} runs`
                    : "— runs"
                }
                metrics={[
                  {
                    label: "Average latency",
                    value: `${(groqStage?.avg_latency_ms ?? stats.kpis.avg_groq_latency_ms).toLocaleString()} ms`,
                  },
                  {
                    label: "Prompt tokens",
                    value: groqTokenBreakdown?.prompt.toLocaleString() ?? "—",
                  },
                  {
                    label: "Completion tokens",
                    value:
                      groqTokenBreakdown?.completion.toLocaleString() ?? "—",
                  },
                  {
                    label: "Fallback count",
                    value: stats.kpis.groq_fallback_count.toLocaleString(),
                  },
                ]}
                tasks={groqStage?.tasks ?? []}
              />
              <PipelineCard
                title="Local ML Engine"
                badge="Tag classification + staff routing"
                icon={BrainCircuit}
                accent="var(--chart-4)"
                models={[
                  {
                    label: "Classifier",
                    model: classifierStage?.model ?? "—",
                  },
                  {
                    label: "Staff matcher",
                    model: staffMatcherStage?.model ?? "—",
                  },
                ]}
                runtime={
                  [
                    ...new Set(
                      [
                        classifierStage?.runtime,
                        staffMatcherStage?.runtime,
                      ].filter((runtime): runtime is string => Boolean(runtime))
                    ),
                  ].join(" · ") || "—"
                }
                totalRuns={
                  classifierStage
                    ? `${classifierStage.total_runs.toLocaleString()} classifications`
                    : "— classifications"
                }
                metrics={[
                  {
                    label: "Average confidence",
                    value: formatConfidence(
                      stats.kpis.avg_classifier_confidence
                    ),
                  },
                  {
                    label: "Staff routing rate",
                    value: formatPercent(stats.kpis.staff_match_rate_pct),
                  },
                  {
                    label: "Active cached staff",
                    value: staffMatcherStage?.metric_value ?? "—",
                  },
                ]}
                tasks={[
                  ...new Set([
                    ...(classifierStage?.tasks ?? []),
                    ...(staffMatcherStage?.tasks ?? []),
                  ]),
                ]}
              />
            </div>
          </section>
        </>
      ) : !isLoading && !error ? (
        <p className="text-sm text-muted-foreground">
          Monitoring data is unavailable.
        </p>
      ) : (
        <div className="grid gap-5 xl:grid-cols-3">
          {Array.from({ length: 3 }, (_, index) => (
            <Card key={index} className="shadow-sm">
              <CardHeader>
                <Skeleton className="h-5 w-40" />
                <Skeleton className="h-4 w-52" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-[240px] w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </main>
  )
}
