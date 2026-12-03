"""
MailOps Backend Test & Showcase Seeder (test.py)
-----------------------------------------------
Generates realistic multi-persona support emails to test end-to-end ingestion,
ML triage (DeBERTa + Groq + MiniLM), and monitoring telemetry.

Modes:
  1. webhook (default): Posts Resend-formatted `email.received` events directly
     to your backend's `/webhooks/resend/inbound` endpoint (no public tunnel needed).
  2. resend: Sends real emails via the Resend API using `RESEND_API_KEY` with
     different sender display names so Resend routes them to your inbound webhook.
  3. metrics: Prints current `/dashboard/overview` and `/monitoring/stats` KPIs.

Examples:
  python test.py
  python test.py --mode webhook --count 7
  python test.py --mode resend --to support@yourdomain.resend.app --count 3
  python test.py --mode metrics
"""

import argparse
import os
import sys
import time
from pathlib import Path
from typing import List, Optional

import httpx
import resend
from dotenv import load_dotenv

ENV_PATH = Path(__file__).resolve().parent / ".env"
load_dotenv(dotenv_path=ENV_PATH, override=True)

DEFAULT_BASE_URL = os.getenv("BACKEND_BASE_URL", "http://127.0.0.1:8000").rstrip("/")
RESEND_API_KEY = os.getenv("RESEND_API_KEY", "").strip()
RESEND_FROM_EMAIL = os.getenv("RESEND_FROM_EMAIL", "onboarding@resend.dev").strip()

SAMPLE_EMAILS: List[dict] = [
    {
        "from_name": "Aarav Mehta",
        "from_email": "aarav.mehta@acme-corp.io",
        "subject": "Locked out of SSO after MFA reset",
        "body": (
            "Hi Support,\n\n"
            "I reset my authenticator app this morning and now Okta SSO keeps "
            "rejecting my login with 'Invalid MFA token'. I cannot access Jira "
            "or our internal dashboard. Could someone reset my MFA enrollment?"
        ),
    },
    {
        "from_name": "Sophia Chen",
        "from_email": "sophia.chen@northstar.dev",
        "subject": "Production checkout throws 500 error on Safari",
        "body": (
            "Hello team,\n\n"
            "Customers on Safari 18 are hitting a TypeError in the payment "
            "confirmation modal right after clicking 'Pay Now'. Chrome works "
            "fine, but Safari crashes and never redirects to the receipt page."
        ),
    },
    {
        "from_name": "Marcus Vance",
        "from_email": "marcus.vance@fieldops.co",
        "subject": "Office VPN drops every 10 minutes on MacBook",
        "body": (
            "Hi IT,\n\n"
            "Since yesterday afternoon our WireGuard VPN tunnel disconnects "
            "every 10 minutes and DNS fails to resolve internal staging hosts "
            "until I manually reconnect. Multiple people on Floor 4 see this."
        ),
    },
    {
        "from_name": "Priya Nair",
        "from_email": "priya.nair@designhub.in",
        "subject": "Docking station USB-C port not charging ThinkPad",
        "body": (
            "Hey team,\n\n"
            "My desk docking station stopped delivering power over USB-C and "
            "my external 4K monitor flickers whenever the cable moves slightly. "
            "Can I get a replacement dock or power adapter?"
        ),
    },
    {
        "from_name": "Daniel Brooks",
        "from_email": "dbrooks@finledger.com",
        "subject": "Duplicate invoice charged for April Pro seat",
        "body": (
            "Hi Billing,\n\n"
            "We noticed two separate charges of $149 on April 2 for the same "
            "workspace subscription (INV-8841 and INV-8842). Please refund the "
            "duplicate invoice and send an updated PDF receipt."
        ),
    },
    {
        "from_name": "Elena Rostova",
        "from_email": "elena.rostova@enterprise-media.org",
        "subject": "Urgent: Postgres read replica lag breaking reports",
        "body": (
            "Support team,\n\n"
            "Our analytics export queries have been timing out for 2 hours and "
            "Supabase logs show connection pool exhaustion and slow SQL queries "
            "on the reporting schema. This is blocking our executive review."
        ),
    },
    {
        "from_name": "Noah Williams",
        "from_email": "noah.w@brightpath.edu",
        "subject": "Question about exporting monthly ticket metrics to CSV",
        "body": (
            "Hi there,\n\n"
            "We love the new AI triage dashboard! Is there a built-in way to "
            "export monthly ticket resolution times and tag breakdowns to CSV "
            "for our quarterly ops review?"
        ),
    },
]


def extract_bare_email(address: str) -> str:
    """Extracts bare email from 'Name <email@domain>' or returns trimmed address."""
    if "<" in address and ">" in address:
        return address.split("<")[1].split(">")[0].strip()
    return address.strip()


def send_via_resend(to_address: str, count: int, delay: float) -> None:
    """Sends real emails via Resend API using different sender display names."""
    if not RESEND_API_KEY:
        print("Error: RESEND_API_KEY is missing in ml-service/.env", file=sys.stderr)
        sys.exit(1)

    resend.api_key = RESEND_API_KEY
    from_bare = extract_bare_email(RESEND_FROM_EMAIL)
    batch = SAMPLE_EMAILS[:count]

    print(f"\nSending {len(batch)} real emails via Resend -> {to_address}")
    print(f"Using verified sender address: {from_bare}\n")

    for idx, sample in enumerate(batch, start=1):
        sender_header = f"{sample['from_name']} <{from_bare}>"
        try:
            resp = resend.Emails.send(
                {
                    "from": sender_header,
                    "to": [to_address],
                    "reply_to": sample["from_email"],
                    "subject": sample["subject"],
                    "text": sample["body"],
                }
            )
            resend_id = resp.get("id") if isinstance(resp, dict) else resp
            print(
                f"  [{idx}/{len(batch)}] Sent as '{sample['from_name']}' "
                f"| Subject: {sample['subject']} | Resend ID: {resend_id}"
            )
        except Exception as exc:
            print(f"  [{idx}/{len(batch)}] FAILED for '{sample['from_name']}': {exc}")

        if idx < len(batch) and delay > 0:
            time.sleep(delay)


def trigger_inbound_webhook(base_url: str, count: int, delay: float) -> None:
    """Posts Resend-style 'email.received' payloads directly to /webhooks/resend/inbound."""
    endpoint = f"{base_url}/webhooks/resend/inbound"
    batch = SAMPLE_EMAILS[:count]

    print(f"\nPosting {len(batch)} inbound email events -> {endpoint}\n")

    with httpx.Client(timeout=60.0) as client:
        for idx, sample in enumerate(batch, start=1):
            payload = {
                "type": "email.received",
                "created_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
                "data": {
                    "from": f"{sample['from_name']} <{sample['from_email']}>",
                    "to": ["support@mailops.local"],
                    "subject": sample["subject"],
                    "text": sample["body"],
                },
            }
            try:
                resp = client.post(endpoint, json=payload)
                resp.raise_for_status()
                result = resp.json()
                print(
                    f"  [{idx}/{len(batch)}] {sample['from_name']} -> "
                    f"Tag: {result.get('category')} ({result.get('confidence')}) | "
                    f"Suggested: {result.get('suggested_person') or 'None'}"
                )
            except Exception as exc:
                print(f"  [{idx}/{len(batch)}] FAILED: {exc}")

            if idx < len(batch) and delay > 0:
                time.sleep(delay)


def print_showcase_metrics(base_url: str) -> None:
    """Fetches and prints Dashboard + AI Monitoring KPIs for showcase/verification."""
    try:
        with httpx.Client(timeout=60.0) as client:
            overview_res = client.get(f"{base_url}/dashboard/overview")
            overview_res.raise_for_status()
            monitoring_res = client.get(f"{base_url}/monitoring/stats")
            monitoring_res.raise_for_status()
            overview = overview_res.json()
            monitoring = monitoring_res.json()
    except httpx.HTTPError as exc:
        print(
            f"\nCould not fetch showcase metrics from {base_url} ({exc}). "
            "Make sure uvicorn is running and try: python test.py --mode metrics\n",
            file=sys.stderr,
        )
        return

    stats = overview.get("stats", {})
    kpis = monitoring.get("kpis", {})

    print("\n=== MailOps Showcase Metrics ===")
    print(f"  Unread Emails        : {stats.get('unread_emails', 0)}")
    print(f"  Open Tickets         : {stats.get('open_tickets', 0)}")
    print(f"  Critical Alerts      : {stats.get('critical_alerts', 0)}")
    print(f"  Resolved Today       : {stats.get('resolved_today', 0)}")
    print("  --- AI Pipeline Telemetry ---")
    print(f"  Emails Processed     : {kpis.get('total_emails_processed', 0)}")
    print(f"  Groq Summaries       : {kpis.get('groq_summaries_generated', 0)}")
    print(f"  Groq Fallback Count  : {kpis.get('groq_fallback_count', 0)}")
    print(f"  Total Groq Tokens    : {kpis.get('total_groq_tokens', 0)}")
    print(f"  Avg Groq Latency     : {kpis.get('avg_groq_latency_ms', 0)} ms")
    print(f"  Avg DeBERTa Conf.    : {kpis.get('avg_classifier_confidence', 0)}")
    print(f"  Staff Match Rate     : {kpis.get('staff_match_rate_pct', 0)}%")

    tags = monitoring.get("tag_distribution", [])
    if tags:
        summary = ", ".join(f"{item['label']}: {item['count']}" for item in tags)
        print(f"  Tag Distribution     : {summary}")
    print()


def parse_args(argv: Optional[List[str]] = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Test MailOps inbound emails, Resend delivery, and AI telemetry."
    )
    parser.add_argument(
        "--mode",
        choices=["webhook", "resend", "metrics"],
        default="webhook",
        help="webhook: hit /webhooks/resend/inbound directly; resend: send real emails via Resend; metrics: print KPIs only.",
    )
    parser.add_argument(
        "--base-url",
        default=DEFAULT_BASE_URL,
        help=f"FastAPI backend base URL (default: {DEFAULT_BASE_URL})",
    )
    parser.add_argument(
        "--to",
        default="",
        help="Destination Resend inbound email address (required for --mode resend).",
    )
    parser.add_argument(
        "--count",
        type=int,
        default=len(SAMPLE_EMAILS),
        help=f"Number of sample emails to send (1-{len(SAMPLE_EMAILS)}, default: {len(SAMPLE_EMAILS)}).",
    )
    parser.add_argument(
        "--delay",
        type=float,
        default=2.0,
        help="Seconds to wait between requests (default: 2.0).",
    )
    return parser.parse_args(argv)


def main() -> None:
    args = parse_args()
    count = max(1, min(args.count, len(SAMPLE_EMAILS)))

    if args.mode == "resend":
        if not args.to.strip():
            print(
                "Error: --to <your-resend-inbound-email> is required when using --mode resend.",
                file=sys.stderr,
            )
            sys.exit(1)
        send_via_resend(args.to.strip(), count=count, delay=args.delay)
        if args.delay > 0:
            time.sleep(2.0)
    elif args.mode == "webhook":
        trigger_inbound_webhook(args.base_url.rstrip("/"), count=count, delay=args.delay)

    print_showcase_metrics(args.base_url.rstrip("/"))


if __name__ == "__main__":
    main()
