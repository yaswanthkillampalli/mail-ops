export type DistributionItem = {
  label: string
  count: number
}

export type PipelineStage = {
  name: string
  badge: string
  model: string
  runtime: string
  tasks: string[]
  avg_latency_ms: number | null
  total_runs: number
  metric_label: string
  metric_value: string
}

export type MonitoringStats = {
  kpis: {
    total_emails_processed: number
    groq_summaries_generated: number
    groq_fallback_count: number
    total_groq_tokens: number
    avg_groq_latency_ms: number
    avg_classifier_confidence: number
    escalation_rate_pct: number
    staff_match_rate_pct: number
    last_processed_at: string | null
  }
  tag_distribution: DistributionItem[]
  priority_distribution: DistributionItem[]
  sentiment_distribution: DistributionItem[]
  confidence_buckets: DistributionItem[]
  pipeline_stages: PipelineStage[]
}

export type MonitoringKpi = {
  label: string
  value: number | string
  description: string
  icon: import("lucide-react").LucideIcon
}
