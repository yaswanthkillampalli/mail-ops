from datetime import datetime, timezone
from typing import List, Optional

from fastapi import APIRouter
from pydantic import BaseModel

from config import supabase
from helpers import unwrap_relation

router = APIRouter(tags=["Dashboard"])


class DashboardStats(BaseModel):
    unread_emails: int
    open_tickets: int
    critical_alerts: int
    resolved_today: int


class RecentEmailItem(BaseModel):
    id: str
    from_name: Optional[str]
    from_email: str
    subject: Optional[str]
    received_at: str
    status: str
    tag: Optional[str] = None
    priority: Optional[str] = None
    escalation: bool = False


class PendingTicketItem(BaseModel):
    id: str
    email_id: Optional[str]
    title: str
    tag: Optional[str]
    priority: Optional[str]
    status: str
    created_at: str
    assigned_to: Optional[str]


class OperationsOverviewResponse(BaseModel):
    stats: DashboardStats
    recent_emails: List[RecentEmailItem]
    pending_tickets: List[PendingTicketItem]


@router.get("/dashboard/overview", response_model=OperationsOverviewResponse)
def get_operations_overview(limit: int = 5):
    """Returns KPI counts, recent emails, and pending tickets for the Dashboard page."""
    start_of_today = (
        datetime.now(timezone.utc)
        .replace(hour=0, minute=0, second=0, microsecond=0)
        .isoformat()
    )

    unread_res = (
        supabase.table("emails")
        .select("id", count="exact", head=True)
        .eq("status", "unread")
        .execute()
    )
    open_tickets_res = (
        supabase.table("tickets")
        .select("id", count="exact", head=True)
        .eq("status", "Open")
        .execute()
    )
    critical_res = (
        supabase.table("tickets")
        .select("id", count="exact", head=True)
        .eq("priority", "Critical")
        .neq("status", "Resolved")
        .execute()
    )
    resolved_today_res = (
        supabase.table("tickets")
        .select("id", count="exact", head=True)
        .eq("status", "Resolved")
        .gte("resolved_at", start_of_today)
        .execute()
    )

    emails_res = (
        supabase.table("emails")
        .select(
            "id, from_name, from_email, subject, received_at, status, "
            "email_analysis(tag, priority, escalation)"
        )
        .neq("status", "archived")
        .order("received_at", desc=True)
        .limit(limit)
        .execute()
    )

    recent_emails: List[RecentEmailItem] = []
    for row in emails_res.data or []:
        analysis = unwrap_relation(row.get("email_analysis"))
        recent_emails.append(
            RecentEmailItem(
                id=row["id"],
                from_name=row.get("from_name"),
                from_email=row["from_email"],
                subject=row.get("subject"),
                received_at=row["received_at"],
                status=row.get("status") or "unread",
                tag=analysis.get("tag"),
                priority=analysis.get("priority"),
                escalation=bool(analysis.get("escalation", False)),
            )
        )

    tickets_res = (
        supabase.table("tickets")
        .select("id, email_id, title, tag, priority, status, created_at, assigned_to")
        .neq("status", "Resolved")
        .order("created_at", desc=True)
        .limit(limit)
        .execute()
    )

    pending_tickets = [
        PendingTicketItem(
            id=t["id"],
            email_id=t.get("email_id"),
            title=t["title"],
            tag=t.get("tag"),
            priority=t.get("priority"),
            status=t["status"],
            created_at=t["created_at"],
            assigned_to=t.get("assigned_to"),
        )
        for t in (tickets_res.data or [])
    ]

    return OperationsOverviewResponse(
        stats=DashboardStats(
            unread_emails=unread_res.count or 0,
            open_tickets=open_tickets_res.count or 0,
            critical_alerts=critical_res.count or 0,
            resolved_today=resolved_today_res.count or 0,
        ),
        recent_emails=recent_emails,
        pending_tickets=pending_tickets,
    )
