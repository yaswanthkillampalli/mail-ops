from typing import List, Optional

import httpx
from fastapi import APIRouter, HTTPException, Request
from fastapi.concurrency import run_in_threadpool
from pydantic import BaseModel

from config import RESEND_API_KEY, supabase
from helpers import parse_sender_header
from services.ml_service import load_staff_cache, run_triage_pipeline

router = APIRouter(tags=["ML Triage & Webhooks"])


class EmailRequest(BaseModel):
    email_text: str
    email_id: Optional[str] = None


class AnalyzeResponse(BaseModel):
    category: str
    confidence: float
    summary: str
    core_issue: Optional[str] = None
    priority: Optional[str] = None
    sentiment: Optional[str] = None
    escalation: bool = False
    reply_suggestions: List[str] = []
    suggested_person: Optional[str]
    suggested_staff_id: Optional[str]


@router.post("/staff/refresh")
def refresh_staff_cache():
    """Reloads active staff and recomputes embeddings if public.staff changes."""
    count = load_staff_cache()
    return {"status": "ok", "active_staff_loaded": count}


@router.post("/analyze", response_model=AnalyzeResponse)
def analyze_email(payload: EmailRequest):
    """Runs ML triage on an email and optionally persists results to public.email_analysis."""
    cleaned_text = payload.email_text.strip()
    if not cleaned_text:
        raise HTTPException(status_code=400, detail="email_text cannot be empty")

    return run_triage_pipeline(cleaned_text, email_id=payload.email_id)


@router.post("/webhooks/resend/inbound")
async def receive_resend_inbound(request: Request):
    """
    Webhook target for Resend 'email.received' events.
    Fetches full email body from Resend Receiving API, stores in public.emails,
    and runs DeBERTa + Groq + MiniLM triage automatically.
    """
    event = await request.json()
    if event.get("type") != "email.received":
        return {"status": "ignored", "type": event.get("type")}

    data = event.get("data") or {}
    resend_email_id = data.get("email_id")
    sender_raw = data.get("from") or ""
    subject = data.get("subject") or "(No Subject)"

    from_name, from_email = parse_sender_header(sender_raw)
    body_text = data.get("text") or ""
    body_html = data.get("html")

    if resend_email_id and RESEND_API_KEY and not body_text:
        async with httpx.AsyncClient() as client:
            resp = await client.get(
                f"https://api.resend.com/emails/receiving/{resend_email_id}",
                headers={"Authorization": f"Bearer {RESEND_API_KEY}"},
                timeout=15.0,
            )
            if resp.status_code == 200:
                full_email = resp.json()
                body_text = full_email.get("text") or ""
                body_html = full_email.get("html") or body_html

    insert_res = (
        supabase.table("emails")
        .insert(
            {
                "from_email": from_email,
                "from_name": from_name,
                "subject": subject,
                "body_text": body_text,
                "body_html": body_html,
                "status": "unread",
            }
        )
        .execute()
    )
    saved_email = insert_res.data[0]
    new_email_id = saved_email["id"]

    analysis_text = f"Subject: {subject}\n\n{body_text}".strip()
    triage = await run_in_threadpool(run_triage_pipeline, analysis_text, new_email_id)

    return {
        "status": "processed",
        "email_id": new_email_id,
        "category": triage["category"],
        "confidence": triage["confidence"],
        "suggested_person": triage["suggested_person"],
    }
