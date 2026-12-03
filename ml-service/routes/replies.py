from typing import List, Optional

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from config import supabase
from helpers import format_reply_subject, unwrap_relation

router = APIRouter(tags=["Replies"])


class OriginalEmailBrief(BaseModel):
    id: str
    from_name: Optional[str]
    from_email: str
    subject: Optional[str]
    body_text: Optional[str] = None
    received_at: Optional[str] = None


class ReplyThreadItem(BaseModel):
    id: str
    email_id: str
    reply_subject: str
    reply_body: str
    sent_at: str
    was_ai_suggestion: bool
    recipient_name: Optional[str]
    recipient_email: str
    original_email: OriginalEmailBrief


class RepliesListResponse(BaseModel):
    total: int
    ai_count: int
    manual_count: int
    replies: List[ReplyThreadItem]


def _build_reply_thread_item(row: dict) -> ReplyThreadItem:
    email_info = unwrap_relation(row.get("emails"))
    orig_subject = email_info.get("subject") or "(No Subject)"
    reply_subject = format_reply_subject(orig_subject)
    recipient_name = email_info.get("from_name")
    recipient_email = email_info.get("from_email") or ""

    return ReplyThreadItem(
        id=row["id"],
        email_id=row["email_id"],
        reply_subject=reply_subject,
        reply_body=row["reply_body"],
        sent_at=row["sent_at"],
        was_ai_suggestion=bool(row.get("was_ai_suggestion", False)),
        recipient_name=recipient_name,
        recipient_email=recipient_email,
        original_email=OriginalEmailBrief(
            id=email_info.get("id") or row["email_id"],
            from_name=recipient_name,
            from_email=recipient_email,
            subject=orig_subject,
            body_text=email_info.get("body_text"),
            received_at=email_info.get("received_at"),
        ),
    )


@router.get("/replies", response_model=RepliesListResponse)
def list_replies(search: Optional[str] = None):
    """Powers the Replies list, AI vs Manual counters, and detail view."""
    res = (
        supabase.table("replies")
        .select(
            "id, email_id, reply_body, sent_at, was_ai_suggestion, "
            "emails(id, from_name, from_email, subject, body_text, received_at)"
        )
        .order("sent_at", desc=True)
        .execute()
    )

    items: List[ReplyThreadItem] = []
    ai_count = 0
    manual_count = 0
    term = search.strip().lower() if search and search.strip() else None

    for row in res.data or []:
        item = _build_reply_thread_item(row)

        if term:
            haystack = (
                f"{item.recipient_name or ''} {item.recipient_email} "
                f"{item.reply_subject} {item.reply_body}"
            ).lower()
            if term not in haystack:
                continue

        if item.was_ai_suggestion:
            ai_count += 1
        else:
            manual_count += 1

        items.append(item)

    return RepliesListResponse(
        total=len(items),
        ai_count=ai_count,
        manual_count=manual_count,
        replies=items,
    )


@router.get("/replies/{reply_id}", response_model=ReplyThreadItem)
def get_reply_detail(reply_id: str):
    """Fetches a single sent reply with its original email context."""
    res = (
        supabase.table("replies")
        .select(
            "id, email_id, reply_body, sent_at, was_ai_suggestion, "
            "emails(id, from_name, from_email, subject, body_text, received_at)"
        )
        .eq("id", reply_id)
        .limit(1)
        .execute()
    )
    if not res.data:
        raise HTTPException(status_code=404, detail="Reply not found")

    return _build_reply_thread_item(res.data[0])
