from typing import Any, Optional


def unwrap_relation(value: Any) -> dict:
    """Normalizes a Supabase joined relation (list, dict, or None) to a dict."""
    if isinstance(value, list):
        return value[0] if value else {}
    if isinstance(value, dict):
        return value
    return {}


def format_reply_subject(subject: Optional[str], fallback: str = "(No Subject)") -> str:
    """Ensures a reply subject starts with 'Re: ' without duplicating it."""
    base = subject or fallback
    return base if base.lower().startswith("re:") else f"Re: {base}"


def parse_sender_header(sender_raw: str) -> tuple[Optional[str], str]:
    """Parses 'Display Name <email@domain.com>' into (name, email)."""
    from_name: Optional[str] = None
    from_email = sender_raw.strip()

    if "<" in sender_raw and ">" in sender_raw:
        from_name = sender_raw.split("<")[0].strip().strip('"') or None
        from_email = sender_raw.split("<")[1].split(">")[0].strip()

    return from_name, from_email
