import logging
import os
from pathlib import Path

import resend
from dotenv import load_dotenv
from groq import Groq
from supabase import Client, create_client

logger = logging.getLogger("uvicorn.error")

# Load .env reliably from the ml-service directory
ENV_PATH = Path(__file__).resolve().parent / ".env"
load_dotenv(dotenv_path=ENV_PATH, override=True)

GROQ_API_KEY = os.getenv("GROQ_API_KEY", "").strip()
SUPABASE_URL = os.getenv("SUPABASE_URL", "").strip()
SUPABASE_SERVICE_ROLE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "").strip()
RESEND_API_KEY = os.getenv("RESEND_API_KEY", "").strip()
RESEND_FROM_EMAIL = os.getenv("RESEND_FROM_EMAIL", "onboarding@resend.dev").strip()

if not GROQ_API_KEY:
    raise RuntimeError(f"GROQ_API_KEY is missing in {ENV_PATH}")
if not SUPABASE_URL or not SUPABASE_SERVICE_ROLE_KEY:
    raise RuntimeError(f"Supabase credentials are missing in {ENV_PATH}")

if RESEND_API_KEY:
    resend.api_key = RESEND_API_KEY

groq_client = Groq(api_key=GROQ_API_KEY)
supabase: Client = create_client(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)

# Maps descriptive zero-shot labels -> exact email_analysis.tag check constraint values
LABEL_TO_DB_TAG = {
    "login, password, or account access problem": "Access",
    "software bug, crash, or application error": "Software",
    "network, wifi, VPN, or internet connection issue": "Network",
    "hardware, laptop, or physical device issue": "Hardware",
    "billing, invoice, or payment inquiry": "Billing",
    "customer complaint or service escalation": "Complaint",
    "general information or feature request": "Info",
}

# Tags that map to a staff specialty (Billing, Complaint, Info intentionally omitted -> None)
TAG_TO_SPECIALTY = {
    "Access": "Security",
    "Software": "Software",
    "Network": "Network",
    "Hardware": "Hardware",
}

# Enriches single-word specialties in public.staff for better MiniLM semantic matching
SPECIALTY_CONTEXT = {
    "Database": "Database, SQL queries, migrations, data sync, backups, Supabase, PostgreSQL, schema errors",
    "Hardware": "Hardware, laptops, monitors, keyboards, battery, printers, docking stations, physical devices",
    "Software": "Software, bugs, application errors, frontend, backend, API failures, UI glitches, crashes",
    "Security": "Security, login, passwords, SSO, MFA, account lockout, access permissions, authentication",
    "Network": "Network, Wi-Fi, VPN, DNS, firewall, slow internet, connection timeouts, routing",
}
