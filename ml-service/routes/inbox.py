from typing import List, Optional

import resend
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from config import RESEND_API_KEY, RESEND_FROM_EMAIL, logger, supabase
from helpers import format_reply_subject, unwrap_relation
from services.ml_service import resolve_suggested_person

router = APIRouter(tags=["Inbox"])


class EmailListItem(BaseModel):
    id: str
    from_name: Optional[str]
    from_email: str
    subject: Optional[str]
    received_at: str
    status: str
    tag: Optional[str] = None
    priority: Optional[str] = None
    escalation: bool = False


class EmailInboxResponse(BaseModel):
    total: int
    emails: List[EmailListItem]


class EmailAnalysisDetail(BaseModel):
    id: Optional[str] = None
    tag: Optional[str] = None
    priority: Optional[str] = None
    sentiment: Optional[str] = None
    escalation: bool = False
    summary: Optional[str] = None
    core_issue: Optional[str] = None
    reply_suggestions: List[str] = []
    confidence: Optional[float] = None
    suggested_staff_id: Optional[str] = None
    suggested_person: Optional[str] = None


class ReplyItem(BaseModel):
    id: str
    reply_body: str
    sent_at: str
    was_ai_suggestion: bool


class EmailDetailResponse(BaseModel):
    id: str
    from_name: Optional[str]
    from_email: str
    subject: Optional[str]
    body_text: Optional[str]
    body_html: Optional[str]
    received_at: str
    status: str
    analysis: Optional[EmailAnalysisDetail] = None
    replies: List[ReplyItem] = []


class ReplyRequest(BaseModel):
    reply_body: str
    was_ai_suggestion: bool = False


class CreateTicketRequest(BaseModel):
    title: Optional[str] = None
    assigned_to: Optional[str] = None
    notes: Optional[str] = None


@router.get("/emails", response_model=EmailInboxResponse)
def list_emails(
    search: Optional[str] = None,
    tag: Optional[str] = None,
    priority: Optional[str] = None,
    status: Optional[str] = None,
):
    """Powers the left inbox list with search, tag, priority, and status filters."""
    query = (
        supabase.table("emails")
        .select(
            "id, from_name, from_email, subject, received_at, status, "
            "email_analysis(tag, priority, escalation)"
        )
        .order("received_at", desc=True)
    )

    if status:
        query = query.eq("status", status)
    else:
        query = query.neq("status", "archived")

    if search and search.strip():
        term = search.strip()
        query = query.or_(
            f"subject.ilike.%{term}%,from_name.ilike.%{term}%,from_email.ilike.%{term}%"
        )

    res = query.execute()
    items: List[EmailListItem] = []

    for row in res.data or []:
        analysis = unwrap_relation(row.get("email_analysis"))
        row_tag = analysis.get("tag")
        row_priority = analysis.get("priority")

        if tag and (row_tag or "").lower() != tag.lower():
            continue
        if priority and (row_priority or "").lower() != priority.lower():
            continue

        items.append(
            EmailListItem(
                id=row["id"],
                from_name=row.get("from_name"),
                from_email=row["from_email"],
                subject=row.get("subject"),
                received_at=row["received_at"],
                status=row.get("status") or "unread",
                tag=row_tag,
                priority=row_priority,
                escalation=bool(analysis.get("escalation", False)),
            )
        )

    return EmailInboxResponse(total=len(items), emails=items)


@router.get("/emails/{email_id}", response_model=EmailDetailResponse)
def get_email_detail(email_id: str, mark_read: bool = True):
    """Powers the right detail pane (AI Summary, Core Issue, Reply Suggestions, Thread)."""
    email_res = (
        supabase.table("emails")
        .select("*, email_analysis(*), replies(*)")
        .eq("id", email_id)
        .limit(1)
        .execute()
    )

    if not email_res.data:
        raise HTTPException(status_code=404, detail="Email not found")

    row = email_res.data[0]
    current_status = row.get("status") or "unread"

    if mark_read and current_status == "unread":
        supabase.table("emails").update({"status": "read"}).eq("id", email_id).execute()
        current_status = "read"

    analysis_raw = unwrap_relation(row.get("email_analysis"))
    analysis_detail = None
    if analysis_raw:
        suggested_id = analysis_raw.get("suggested_staff_id")
        analysis_detail = EmailAnalysisDetail(
            id=analysis_raw.get("id"),
            tag=analysis_raw.get("tag"),
            priority=analysis_raw.get("priority"),
            sentiment=analysis_raw.get("sentiment"),
            escalation=bool(analysis_raw.get("escalation", False)),
            summary=analysis_raw.get("summary"),
            core_issue=analysis_raw.get("core_issue"),
            reply_suggestions=analysis_raw.get("reply_suggestions") or [],
            confidence=analysis_raw.get("confidence"),
            suggested_staff_id=suggested_id,
            suggested_person=resolve_suggested_person(suggested_id),
        )

    raw_replies = sorted(
        row.get("replies") or [],
        key=lambda r: r.get("sent_at") or "",
    )
    replies = [
        ReplyItem(
            id=r["id"],
            reply_body=r["reply_body"],
            sent_at=r["sent_at"],
            was_ai_suggestion=bool(r.get("was_ai_suggestion", False)),
        )
        for r in raw_replies
    ]

    return EmailDetailResponse(
        id=row["id"],
        from_name=row.get("from_name"),
        from_email=row["from_email"],
        subject=row.get("subject"),
        body_text=row.get("body_text"),
        body_html=row.get("body_html"),
        received_at=row["received_at"],
        status=current_status,
        analysis=analysis_detail,
        replies=replies,
    )


@router.post("/emails/{email_id}/reply")
def send_email_reply(email_id: str, payload: ReplyRequest):
    """Sends the reply email via Resend and logs it in public.replies."""
    body_text = payload.reply_body.strip()
    if not body_text:
        raise HTTPException(status_code=400, detail="reply_body cannot be empty")
    if not RESEND_API_KEY:
        raise HTTPException(status_code=500, detail="RESEND_API_KEY is not configured")

    email_res = (
        supabase.table("emails")
        .select("id, from_email, from_name, subject")
        .eq("id", email_id)
        .limit(1)
        .execute()
    )
    if not email_res.data:
        raise HTTPException(status_code=404, detail="Original email not found")

    orig = email_res.data[0]
    reply_subject = format_reply_subject(orig.get("subject"), fallback="Support Request")

    try:
        resend_response = resend.Emails.send(
            {
                "from": RESEND_FROM_EMAIL,
                "to": [orig["from_email"]],
                "subject": reply_subject,
                "text": body_text,
            }
        )
    except Exception as exc:
        logger.error(f"Resend send failed: {exc}")
        raise HTTPException(
            status_code=502,
            detail=f"Failed to send email via Resend: {exc}",
        )

    db_res = (
        supabase.table("replies")
        .insert(
            {
                "email_id": email_id,
                "reply_body": body_text,
                "was_ai_suggestion": payload.was_ai_suggestion,
            }
        )
        .execute()
    )

    return {
        "status": "sent",
        "resend_id": resend_response.get("id") if isinstance(resend_response, dict) else None,
        "reply": db_res.data[0] if db_res.data else None,
    }


@router.post("/emails/{email_id}/create-ticket")
def create_ticket_from_email(
    email_id: str,
    payload: CreateTicketRequest = CreateTicketRequest(),
):
    """Creates a ticket in public.tickets using the email's analysis & suggested staff."""
    email_res = (
        supabase.table("emails")
        .select("id, subject, body_text, email_analysis(tag, priority, core_issue, suggested_staff_id)")
        .eq("id", email_id)
        .limit(1)
        .execute()
    )
    if not email_res.data:
        raise HTTPException(status_code=404, detail="Email not found")

    email_row = email_res.data[0]
    analysis = unwrap_relation(email_row.get("email_analysis"))

    ticket_title = (
        payload.title
        or analysis.get("core_issue")
        or email_row.get("subject")
        or "Support Request"
    )
    assignee = payload.assigned_to or analysis.get("suggested_staff_id")

    ticket_res = (
        supabase.table("tickets")
        .insert(
            {
                "email_id": email_id,
                "title": ticket_title,
                "tag": analysis.get("tag"),
                "priority": analysis.get("priority") or "Medium",
                "status": "Open",
                "notes": payload.notes,
                "assigned_to": assignee,
            }
        )
        .execute()
    )
    return {"status": "created", "ticket": ticket_res.data[0] if ticket_res.data else None}


@router.post("/emails/{email_id}/archive")
def archive_email(email_id: str):
    """Marks the email as archived."""
    res = (
        supabase.table("emails")
        .update({"status": "archived"})
        .eq("id", email_id)
        .execute()
    )
    if not res.data:
        raise HTTPException(status_code=404, detail="Email not found")
    return {"status": "archived", "email_id": email_id}


@router.post("/emails/{email_id}/escalate")
def escalate_email(email_id: str):
    """Flags escalation = true on email_analysis and updates any linked open ticket."""
    analysis_res = (
        supabase.table("email_analysis")
        .update({"escalation": True, "priority": "Critical"})
        .eq("email_id", email_id)
        .execute()
    )
    if not analysis_res.data:
        raise HTTPException(status_code=404, detail="Email analysis record not found")

    supabase.table("tickets").update(
        {"status": "Escalated", "priority": "Critical"}
    ).eq("email_id", email_id).neq("status", "Resolved").execute()

    return {"status": "escalated", "email_id": email_id}
