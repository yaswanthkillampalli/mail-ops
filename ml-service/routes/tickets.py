from datetime import datetime, timezone
from typing import Dict, List, Literal, Optional

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from config import supabase
from helpers import unwrap_relation

router = APIRouter(tags=["Tickets"])

TicketStatus = Literal["Open", "In Progress", "Escalated", "Resolved"]
TicketPriority = Literal["Critical", "High", "Medium", "Low"]


class TicketAssignee(BaseModel):
    id: str
    name: str
    email: str
    specialty: Optional[str] = None
    avatar_initials: Optional[str] = None


class KanbanTicketItem(BaseModel):
    id: str
    email_id: Optional[str] = None
    title: str
    tag: Optional[str] = None
    priority: Optional[str] = None
    status: str
    notes: Optional[str] = None
    created_at: str
    updated_at: Optional[str] = None
    resolved_at: Optional[str] = None
    sender_name: Optional[str] = None
    sender_email: Optional[str] = None
    assignee: Optional[TicketAssignee] = None


class TicketColumnCounts(BaseModel):
    open: int
    in_progress: int
    escalated: int
    resolved: int


class KanbanBoardResponse(BaseModel):
    total: int
    counts: TicketColumnCounts
    columns: Dict[str, List[KanbanTicketItem]]


class UpdateTicketRequest(BaseModel):
    status: Optional[TicketStatus] = None
    assigned_to: Optional[str] = None
    priority: Optional[TicketPriority] = None
    notes: Optional[str] = None
    unassign: bool = False


@router.get("/tickets", response_model=KanbanBoardResponse)
def get_tickets_board(search: Optional[str] = None):
    """Fetches all tickets joined with sender & staff details, grouped into 4 Kanban columns."""
    res = (
        supabase.table("tickets")
        .select(
            "id, email_id, title, tag, priority, status, notes, "
            "created_at, updated_at, resolved_at, assigned_to, "
            "emails(from_name, from_email), "
            "staff(id, name, email, specialty, avatar_initials)"
        )
        .order("created_at", desc=True)
        .execute()
    )

    columns: Dict[str, List[KanbanTicketItem]] = {
        "Open": [],
        "In Progress": [],
        "Escalated": [],
        "Resolved": [],
    }

    term = search.strip().lower() if search and search.strip() else None

    for row in res.data or []:
        email_info = unwrap_relation(row.get("emails"))
        staff_info = unwrap_relation(row.get("staff"))

        sender_name = email_info.get("from_name")
        sender_email = email_info.get("from_email")
        title = row.get("title") or ""
        tag = row.get("tag")
        priority = row.get("priority")
        status = row.get("status") or "Open"

        if term:
            haystack = f"{title} {tag or ''} {priority or ''} {sender_name or ''} {sender_email or ''}".lower()
            if term not in haystack:
                continue

        assignee = None
        if staff_info and staff_info.get("id"):
            assignee = TicketAssignee(
                id=staff_info["id"],
                name=staff_info["name"],
                email=staff_info["email"],
                specialty=staff_info.get("specialty"),
                avatar_initials=staff_info.get("avatar_initials"),
            )

        item = KanbanTicketItem(
            id=row["id"],
            email_id=row.get("email_id"),
            title=title,
            tag=tag,
            priority=priority,
            status=status,
            notes=row.get("notes"),
            created_at=row["created_at"],
            updated_at=row.get("updated_at"),
            resolved_at=row.get("resolved_at"),
            sender_name=sender_name,
            sender_email=sender_email,
            assignee=assignee,
        )

        if status in columns:
            columns[status].append(item)
        else:
            columns["Open"].append(item)

    counts = TicketColumnCounts(
        open=len(columns["Open"]),
        in_progress=len(columns["In Progress"]),
        escalated=len(columns["Escalated"]),
        resolved=len(columns["Resolved"]),
    )

    total = counts.open + counts.in_progress + counts.escalated + counts.resolved
    return KanbanBoardResponse(total=total, counts=counts, columns=columns)


@router.patch("/tickets/{ticket_id}")
def update_ticket(ticket_id: str, payload: UpdateTicketRequest):
    """Moves a ticket between Kanban columns, assigns/unassigns staff, or updates priority/notes."""
    update_data: dict = {}

    if payload.status is not None:
        update_data["status"] = payload.status
        if payload.status == "Resolved":
            update_data["resolved_at"] = datetime.now(timezone.utc).isoformat()
        else:
            update_data["resolved_at"] = None

    if payload.unassign:
        update_data["assigned_to"] = None
    elif payload.assigned_to is not None:
        update_data["assigned_to"] = payload.assigned_to

    if payload.priority is not None:
        update_data["priority"] = payload.priority

    if payload.notes is not None:
        update_data["notes"] = payload.notes

    if not update_data:
        raise HTTPException(status_code=400, detail="No valid fields provided to update")

    res = (
        supabase.table("tickets")
        .update(update_data)
        .eq("id", ticket_id)
        .execute()
    )

    if not res.data:
        raise HTTPException(status_code=404, detail="Ticket not found")

    return {"status": "updated", "ticket": res.data[0]}


@router.get("/staff", response_model=List[TicketAssignee])
def list_active_staff():
    """Returns active staff members for ticket assignment dropdowns."""
    res = (
        supabase.table("staff")
        .select("id, name, email, specialty, avatar_initials")
        .eq("is_active", True)
        .order("name")
        .execute()
    )
    return res.data or []
