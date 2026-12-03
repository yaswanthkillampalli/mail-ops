import json
import time
from typing import List, Optional

from fastapi import HTTPException
from groq import AuthenticationError
from sentence_transformers import SentenceTransformer, util

from config import (
    LABEL_TO_DB_TAG,
    SPECIALTY_CONTEXT,
    TAG_TO_SPECIALTY,
    groq_client,
    logger,
    supabase,
)

ml_models: dict = {}
staff_cache: dict = {
    "records": [],
    "embeddings": None,
}


def load_staff_cache() -> int:
    """Fetches active staff from Supabase and pre-computes their embeddings."""
    response = (
        supabase.table("staff")
        .select("id, name, email, specialty")
        .eq("is_active", True)
        .execute()
    )
    records = response.data or []
    staff_cache["records"] = records

    if not records:
        staff_cache["embeddings"] = None
        return 0

    embedder: SentenceTransformer = ml_models["embedder"]
    staff_profiles = []
    for member in records:
        specialty = (member.get("specialty") or "General Support").strip()
        enriched_skills = SPECIALTY_CONTEXT.get(specialty, specialty)
        staff_profiles.append(f"{specialty}: {enriched_skills}")

    staff_cache["embeddings"] = embedder.encode(staff_profiles, convert_to_tensor=True)
    return len(records)


def resolve_suggested_person(staff_id: Optional[str]) -> Optional[str]:
    """Resolves a staff UUID from cache into 'Name (Specialty)'."""
    if not staff_id:
        return None
    match = next((s for s in staff_cache["records"] if s["id"] == staff_id), None)
    if not match:
        return None
    return f"{match['name']} ({match.get('specialty') or 'Support'})"


def classify_email(text: str) -> tuple[str, float]:
    """Classifies email text into one of the 7 DB tags using DeBERTa zero-shot."""
    truncated_text = text[:2000]
    candidate_labels = list(LABEL_TO_DB_TAG.keys())
    result = ml_models["classifier"](truncated_text, candidate_labels=candidate_labels)
    best_label = result["labels"][0]
    db_tag = LABEL_TO_DB_TAG[best_label]
    confidence = round(float(result["scores"][0]), 2)
    return db_tag, confidence


VALID_PRIORITIES = {"Critical", "High", "Medium", "Low"}
VALID_SENTIMENTS = {"Positive", "Neutral", "Negative", "Frustrated"}


def analyze_with_groq(text: str) -> dict:
    """
    Generates summary, core_issue, priority, sentiment, escalation, and
    reply_suggestions in one Groq JSON call, with a safe fallback snippet.
    """
    truncated_text = text[:2500]
    start = time.perf_counter()
    last_exc: Optional[Exception] = None

    for attempt in range(2):
        try:
            chat_completion = groq_client.chat.completions.create(
                model="openai/gpt-oss-20b",
                response_format={"type": "json_object"},
                messages=[
                    {
                        "role": "system",
                        "content": (
                            "You are an expert customer support triage assistant. "
                            "Analyze the support email and return ONLY valid JSON with these exact keys:\n"
                            '- "summary": string (2 concise lines summarizing the email)\n'
                            '- "core_issue": string (1 short sentence describing the root issue)\n'
                            '- "priority": one of "Critical", "High", "Medium", "Low"\n'
                            '- "sentiment": one of "Positive", "Neutral", "Negative", "Frustrated"\n'
                            '- "escalation": boolean (true if outage, security breach, billing dispute, or urgent blocker)\n'
                            '- "reply_suggestions": array of 2 distinct, helpful, ready-to-send support reply strings tailored to the sender.'
                        ),
                    },
                    {"role": "user", "content": truncated_text},
                ],
                temperature=0.3,
                max_tokens=1200,
            )
            elapsed_ms = int((time.perf_counter() - start) * 1000)
            usage = getattr(chat_completion, "usage", None)
            raw_content = (chat_completion.choices[0].message.content or "").strip()
            parsed = json.loads(raw_content)

            clean = " ".join(text.split())
            fallback_snippet = f"{clean[:150]}..." if len(clean) > 150 else clean

            summary = str(parsed.get("summary") or fallback_snippet).strip()
            core_issue = str(parsed.get("core_issue") or summary).strip()

            raw_priority = str(parsed.get("priority") or "Medium").strip().title()
            priority = raw_priority if raw_priority in VALID_PRIORITIES else "Medium"

            raw_sentiment = str(parsed.get("sentiment") or "Neutral").strip().title()
            sentiment = (
                raw_sentiment
                if raw_sentiment in VALID_SENTIMENTS
                else ("Frustrated" if raw_sentiment in {"Urgent", "Angry"} else "Neutral")
            )
            escalation = bool(parsed.get("escalation", False))

            raw_suggestions = parsed.get("reply_suggestions") or []
            reply_suggestions: List[str] = [
                str(item).strip()
                for item in raw_suggestions
                if isinstance(item, str) and item.strip()
            ][:3]

            return {
                "summary": summary,
                "core_issue": core_issue,
                "priority": priority,
                "sentiment": sentiment,
                "escalation": escalation,
                "reply_suggestions": reply_suggestions,
                "prompt_tokens": getattr(usage, "prompt_tokens", 0) or 0,
                "completion_tokens": getattr(usage, "completion_tokens", 0) or 0,
                "latency_ms": elapsed_ms,
                "used_fallback": False,
            }
        except AuthenticationError:
            raise HTTPException(
                status_code=502,
                detail="Groq authentication failed. Verify GROQ_API_KEY in ml-service/.env.",
            )
        except Exception as exc:
            last_exc = exc
            if attempt == 0:
                time.sleep(1.5)

    elapsed_ms = int((time.perf_counter() - start) * 1000)
    logger.warning(f"Groq analysis failed, using fallback snippet: {last_exc}")
    clean = " ".join(text.split())
    fallback = f"{clean[:150]}..." if len(clean) > 150 else clean
    return {
        "summary": fallback,
        "core_issue": fallback,
        "priority": "Medium",
        "sentiment": "Neutral",
        "escalation": False,
        "reply_suggestions": [],
        "prompt_tokens": 0,
        "completion_tokens": 0,
        "latency_ms": elapsed_ms,
        "used_fallback": True,
    }


def suggest_staff(text: str, db_tag: str) -> tuple[Optional[str], Optional[str]]:
    """Matches the email semantically against cached staff in the target specialty."""
    target_specialty = TAG_TO_SPECIALTY.get(db_tag)
    if not target_specialty:
        return None, None

    records = staff_cache["records"]
    embeddings = staff_cache["embeddings"]
    if not records or embeddings is None:
        return None, None

    candidate_indices = [
        idx
        for idx, member in enumerate(records)
        if (member.get("specialty") or "").strip().lower() == target_specialty.lower()
    ]

    # Allow Database specialists to override Software tickets if semantically closer
    if db_tag == "Software":
        db_indices = [
            idx
            for idx, member in enumerate(records)
            if (member.get("specialty") or "").strip().lower() == "database"
        ]
        candidate_indices.extend(db_indices)

    if not candidate_indices:
        return None, None

    embedder: SentenceTransformer = ml_models["embedder"]
    query_embedding = embedder.encode(
        f"Category: {db_tag}. Email: {text[:2000]}", convert_to_tensor=True
    )

    candidate_embeddings = embeddings[candidate_indices]
    scores = util.cos_sim(query_embedding, candidate_embeddings)[0]
    best_local_idx = int(scores.argmax())
    best_staff = records[candidate_indices[best_local_idx]]

    specialty_label = best_staff.get("specialty") or "Support"
    suggested_person = f"{best_staff['name']} ({specialty_label})"
    return suggested_person, best_staff["id"]


def save_analysis_to_supabase(
    email_id: str,
    db_tag: str,
    confidence: float,
    suggested_staff_id: Optional[str],
    groq_result: dict,
    ml_latency_ms: int,
) -> None:
    """Upserts ML analysis telemetry and results into public.email_analysis."""
    payload = {
        "email_id": email_id,
        "tag": db_tag,
        "confidence": confidence,
        "summary": groq_result["summary"],
        "core_issue": groq_result["core_issue"],
        "priority": groq_result["priority"],
        "sentiment": groq_result["sentiment"],
        "escalation": groq_result["escalation"],
        "reply_suggestions": groq_result["reply_suggestions"],
        "suggested_staff_id": suggested_staff_id,
        "groq_prompt_tokens": groq_result["prompt_tokens"],
        "groq_completion_tokens": groq_result["completion_tokens"],
        "groq_latency_ms": groq_result["latency_ms"],
        "groq_used_fallback": groq_result["used_fallback"],
        "ml_latency_ms": ml_latency_ms,
    }

    existing = (
        supabase.table("email_analysis")
        .select("id")
        .eq("email_id", email_id)
        .limit(1)
        .execute()
    )

    if existing.data:
        supabase.table("email_analysis").update(payload).eq(
            "id", existing.data[0]["id"]
        ).execute()
    else:
        supabase.table("email_analysis").insert(payload).execute()


def run_triage_pipeline(text: str, email_id: Optional[str] = None) -> dict:
    """Runs classification, Groq triage/reply suggestions, and staff routing."""
    ml_start = time.perf_counter()
    db_tag, confidence = classify_email(text)
    ml_latency_ms = int((time.perf_counter() - ml_start) * 1000)

    groq_result = analyze_with_groq(text)
    suggested_person, suggested_staff_id = suggest_staff(text, db_tag)

    if email_id:
        save_analysis_to_supabase(
            email_id=email_id,
            db_tag=db_tag,
            confidence=confidence,
            suggested_staff_id=suggested_staff_id,
            groq_result=groq_result,
            ml_latency_ms=ml_latency_ms,
        )

    return {
        "category": db_tag,
        "confidence": confidence,
        "summary": groq_result["summary"],
        "core_issue": groq_result["core_issue"],
        "priority": groq_result["priority"],
        "sentiment": groq_result["sentiment"],
        "escalation": groq_result["escalation"],
        "reply_suggestions": groq_result["reply_suggestions"],
        "suggested_person": suggested_person,
        "suggested_staff_id": suggested_staff_id,
    }
