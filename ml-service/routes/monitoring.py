from collections import Counter
from typing import List, Optional

from fastapi import APIRouter
from pydantic import BaseModel

from config import supabase
from services.ml_service import staff_cache

router = APIRouter(tags=["Monitoring"])


class DistributionItem(BaseModel):
    label: str
    count: int


class PipelineStageCard(BaseModel):
    name: str
    badge: str
    model: str
    runtime: str
    tasks: List[str]
    avg_latency_ms: Optional[int]
    total_runs: int
    metric_label: str
    metric_value: str


class MonitoringKPIs(BaseModel):
    total_emails_processed: int
    groq_summaries_generated: int
    groq_fallback_count: int
    total_groq_tokens: int
    avg_groq_latency_ms: int
    avg_classifier_confidence: float
    escalation_rate_pct: float
    staff_match_rate_pct: float
    last_processed_at: Optional[str] = None


class AIMonitoringResponse(BaseModel):
    kpis: MonitoringKPIs
    tag_distribution: List[DistributionItem]
    priority_distribution: List[DistributionItem]
    sentiment_distribution: List[DistributionItem]
    confidence_buckets: List[DistributionItem]
    pipeline_stages: List[PipelineStageCard]


@router.get("/monitoring/stats", response_model=AIMonitoringResponse)
def get_ai_monitoring_stats():
    """Returns Groq usage and latency telemetry plus local ML metrics from public.email_analysis."""
    res = (
        supabase.table("email_analysis")
        .select(
            "tag, priority, sentiment, escalation, confidence, "
            "suggested_staff_id, groq_prompt_tokens, groq_completion_tokens, "
            "groq_latency_ms, groq_used_fallback, ml_latency_ms, created_at"
        )
        .order("created_at", desc=True)
        .execute()
    )

    rows = res.data or []
    total = len(rows)
    last_processed_at = rows[0]["created_at"] if rows else None

    tag_counts: Counter = Counter()
    priority_counts: Counter = Counter()
    sentiment_counts: Counter = Counter()
    confidence_buckets: Counter = Counter(
        {
            "High (>= 0.85)": 0,
            "Medium (0.60 - 0.84)": 0,
            "Low (< 0.60)": 0,
        }
    )
    confidences = []
    groq_latencies = []
    ml_latencies = []
    total_prompt_tokens = 0
    total_completion_tokens = 0
    fallback_count = 0
    escalated_count = 0
    staff_matched_count = 0

    for row in rows:
        if row.get("tag"):
            tag_counts[row["tag"]] += 1
        if row.get("priority"):
            priority_counts[row["priority"]] += 1
        if row.get("sentiment"):
            sentiment_counts[row["sentiment"]] += 1

        if row.get("escalation"):
            escalated_count += 1
        if row.get("suggested_staff_id"):
            staff_matched_count += 1

        confidence = row.get("confidence")
        if confidence is not None:
            confidence = float(confidence)
            confidences.append(confidence)
            if confidence >= 0.85:
                confidence_buckets["High (>= 0.85)"] += 1
            elif confidence >= 0.60:
                confidence_buckets["Medium (0.60 - 0.84)"] += 1
            else:
                confidence_buckets["Low (< 0.60)"] += 1

        total_prompt_tokens += int(row.get("groq_prompt_tokens") or 0)
        total_completion_tokens += int(row.get("groq_completion_tokens") or 0)
        if row.get("groq_used_fallback"):
            fallback_count += 1
        if row.get("groq_latency_ms") is not None:
            groq_latencies.append(int(row["groq_latency_ms"]))
        if row.get("ml_latency_ms") is not None:
            ml_latencies.append(int(row["ml_latency_ms"]))

    avg_confidence = (
        round(sum(confidences) / len(confidences), 2) if confidences else 0.0
    )
    avg_groq_latency_ms = (
        int(sum(groq_latencies) / len(groq_latencies)) if groq_latencies else 0
    )
    avg_ml_latency_ms = (
        int(sum(ml_latencies) / len(ml_latencies)) if ml_latencies else None
    )
    escalation_rate = round((escalated_count / total) * 100, 1) if total else 0.0
    staff_match_rate = round((staff_matched_count / total) * 100, 1) if total else 0.0
    groq_success_runs = max(total - fallback_count, 0)

    return AIMonitoringResponse(
        kpis=MonitoringKPIs(
            total_emails_processed=total,
            groq_summaries_generated=groq_success_runs,
            groq_fallback_count=fallback_count,
            total_groq_tokens=total_prompt_tokens + total_completion_tokens,
            avg_groq_latency_ms=avg_groq_latency_ms,
            avg_classifier_confidence=avg_confidence,
            escalation_rate_pct=escalation_rate,
            staff_match_rate_pct=staff_match_rate,
            last_processed_at=last_processed_at,
        ),
        tag_distribution=[
            DistributionItem(label=label, count=count)
            for label, count in tag_counts.most_common()
        ],
        priority_distribution=[
            DistributionItem(label=label, count=count)
            for label, count in priority_counts.most_common()
        ],
        sentiment_distribution=[
            DistributionItem(label=label, count=count)
            for label, count in sentiment_counts.most_common()
        ],
        confidence_buckets=[
            DistributionItem(label=label, count=count)
            for label, count in confidence_buckets.items()
        ],
        pipeline_stages=[
            PipelineStageCard(
                name="Groq Cloud LLM",
                badge="Summarization",
                model="openai/gpt-oss-20b",
                runtime="Groq LPU API",
                tasks=["2-Line Email Summary", "Rate-Limit Fallback Guard"],
                avg_latency_ms=avg_groq_latency_ms,
                total_runs=groq_success_runs,
                metric_label="Tokens Used (In / Out)",
                metric_value=f"{total_prompt_tokens} / {total_completion_tokens}",
            ),
            PipelineStageCard(
                name="DeBERTa Zero-Shot",
                badge="Tag Classification",
                model="MoritzLaurer/deberta-v3-base-zeroshot-v2.0",
                runtime="Local Transformers",
                tasks=["7-Tag Classification", "Confidence Scoring"],
                avg_latency_ms=avg_ml_latency_ms,
                total_runs=total,
                metric_label="Avg Confidence",
                metric_value=f"{int(avg_confidence * 100)}%",
            ),
            PipelineStageCard(
                name="MiniLM Semantic Matcher",
                badge="Staff Routing",
                model="all-MiniLM-L6-v2",
                runtime="Local Sentence-Transformers",
                tasks=["Specialty Filtering", "Cosine Skill Match", "DB Override"],
                avg_latency_ms=None,
                total_runs=staff_matched_count,
                metric_label="Active Staff Cached",
                metric_value=str(len(staff_cache["records"])),
            ),
        ],
    )
