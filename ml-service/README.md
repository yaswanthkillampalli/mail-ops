# MailOps ML Service (Backend)

FastAPI backend powering email ingestion, AI triage, Resend email dispatch/webhooks, Supabase persistence, Kanban ticket management, and monitoring telemetry for **MailOps**.

## Architecture & ML Pipeline

1. **Tag Classification:** `MoritzLaurer/deberta-v3-base-zeroshot-v2.0` (`transformers`) classifies emails into 7 support categories (`Access`, `Software`, `Network`, `Hardware`, `Billing`, `Complaint`, `Info`) with confidence scores.
2. **Structured Triage & Reply Suggestions:** Groq LPU API (`openai/gpt-oss-20b`) generates a 2-line `summary`, `core_issue`, `priority`, `sentiment`, `escalation` flag, and 2 ready-to-send `reply_suggestions` in one JSON call (with automatic retry and fallback guard).
3. **Semantic Staff Routing:** `all-MiniLM-L6-v2` (`sentence-transformers`) matches emails against cached active staff embeddings from `public.staff`.
4. **Email Delivery & Inbound Webhooks:** Resend SDK for outbound replies and `/webhooks/resend/inbound` for `email.received` events.

## Project Structure

```text
ml-service/
├── main.py                  # FastAPI app, lifespan model loader, CORS, router mounting
├── config.py                # .env loading, Groq/Supabase/Resend clients, label mappings
├── helpers.py               # Shared relation, subject, and sender-header helpers
├── services/
│   └── ml_service.py        # DeBERTa, Groq JSON triage, MiniLM staff matching, DB upsert
├── routes/
│   ├── dashboard.py         # GET /dashboard/overview
│   ├── inbox.py             # /emails CRUD, Resend reply, ticket creation, archive, escalate
│   ├── replies.py           # GET /replies, GET /replies/{reply_id}
│   ├── tickets.py           # GET /tickets, PATCH /tickets/{ticket_id}, GET /staff
│   ├── monitoring.py        # GET /monitoring/stats
│   └── ml_triage.py         # POST /analyze, POST /staff/refresh, POST /webhooks/resend/inbound
└── test.py                  # CLI script for webhook seeding, Resend tests, and KPI checks
```

## Environment Variables (`.env`)

Create `ml-service/.env` with:

```env
GROQ_API_KEY=your_groq_api_key
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
RESEND_API_KEY=your_resend_api_key
RESEND_FROM_EMAIL=support@yourdomain.com
```

## Running the Server

Activate your virtual environment and start Uvicorn:

```powershell
.\.venv\Scripts\Activate.ps1
uvicorn main:app --reload --port 8000
```

## API Endpoints

| Area | Method & Path | Description |
| :--- | :--- | :--- |
| **Dashboard** | `GET /dashboard/overview` | KPI counts, recent emails, pending tickets |
| **Inbox** | `GET /emails` | Filterable inbox list (`search`, `tag`, `priority`, `status`) |
| **Inbox** | `GET /emails/{email_id}` | Full email, AI analysis, and reply thread |
| **Inbox** | `POST /emails/{email_id}/reply` | Send reply via Resend and record in `public.replies` |
| **Inbox** | `POST /emails/{email_id}/create-ticket` | Create ticket from email & analysis |
| **Inbox** | `POST /emails/{email_id}/archive` | Archive email |
| **Inbox** | `POST /emails/{email_id}/escalate` | Flag escalation & set linked tickets to `Escalated` |
| **Replies** | `GET /replies`, `GET /replies/{reply_id}` | List/search sent replies with original email context |
| **Tickets** | `GET /tickets`, `PATCH /tickets/{ticket_id}` | 4-column Kanban board & ticket status/assignee updates |
| **Staff** | `GET /staff`, `POST /staff/refresh` | List active staff & refresh MiniLM embedding cache |
| **Monitoring** | `GET /monitoring/stats` | Groq token/latency metrics & ML pipeline distributions |
| **Triage** | `POST /analyze` | Run ML triage on email text and optionally persist |
| **Webhook** | `POST /webhooks/resend/inbound` | Resend `email.received` webhook + auto-triage |

## Testing & Seeding (`test.py`)

```powershell
# Simulate Resend inbound webhooks locally (no public tunnel required)
.\.venv\Scripts\python.exe test.py --mode webhook --count 7

# Send real emails with diverse sender names via Resend API
.\.venv\Scripts\python.exe test.py --mode resend --to support@yourdomain.com --count 3

# Print current Dashboard & AI Monitoring KPIs
.\.venv\Scripts\python.exe test.py --mode metrics
```
