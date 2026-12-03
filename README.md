# MailOps

**MailOps** is an AI-powered support email triage, reply management, and Kanban ticket operations platform. It ingests incoming support emails via Resend, runs a hybrid local + cloud ML triage pipeline (DeBERTa zero-shot classification, Groq structured analysis & reply suggestions, and MiniLM semantic staff routing), persists data in Supabase, and provides a responsive React workspace for support teams.

## Demo

[Watch the MailOps demo video](https://drive.google.com/file/d/1z43lOct-FTzg6ARkW3jIr_NfJJrJbw2Z/view?usp=sharing)

## Key Features

- **Automated Email Ingestion & AI Triage:**
  - Receives inbound emails via `POST /webhooks/resend/inbound`.
  - Classifies emails into 7 support categories (`Access`, `Software`, `Network`, `Hardware`, `Billing`, `Complaint`, `Info`) with **DeBERTa** (`MoritzLaurer/deberta-v3-base-zeroshot-v2.0`).
  - Generates a 2-line summary, core issue, priority, sentiment, escalation flag, and ready-to-send reply suggestions via **Groq** (`openai/gpt-oss-20b`).
  - Recommends the best-matched active staff member using **MiniLM** (`all-MiniLM-L6-v2`) semantic embeddings.
- **Operations Dashboard (`#dashboard`):** Real-time KPIs (unread emails, open tickets, critical alerts, resolved today), recent emails, and pending tickets.
- **Inbox & AI Reply Composer (`#inbox`):** Split-pane email reader with independent scrolling, compact Status/Priority/Category filters, one-click AI reply suggestions, Resend email dispatch, ticket creation, escalation, and archiving.
- **Sent Replies Archive (`#replies`):** Split-pane view of sent responses with AI-assisted vs. manual counts and original email context.
- **Interactive Kanban Board (`#tickets`):** 4-column workflow (`Open`, `In Progress`, `Escalated`, `Resolved`) with drag-and-drop, stage controls, staff assignment, compact click-to-expand cards, and custom slim scrollbars.
- **AI Pipeline Monitoring (`#monitoring`):** Tracks Groq token usage, API latency, fallback counts, classifier confidence buckets, and staff auto-match rates.
- **Light & Dark Theme:** Custom Slate & Indigo palette with a header toggle and `D` keyboard shortcut, plus hover-overlay sidebar navigation and floating toast notifications.

## Repository Structure

```text
mail-ops/
├── frontend/          # React 19 + TypeScript + Vite + Tailwind v4 + shadcn/ui web app
├── ml-service/        # FastAPI + Groq + DeBERTa + MiniLM + Resend + Supabase backend
├── .gitignore
└── README.md
```

- See [frontend/README.md](./frontend/README.md) for frontend setup, structure, and scripts.
- See [ml-service/README.md](./ml-service/README.md) for backend setup, environment variables, API endpoints, and `test.py` usage.

## Quick Start

### 1. Start the Backend (`ml-service`)

```powershell
cd ml-service
.\.venv\Scripts\Activate.ps1
uvicorn main:app --reload --port 8000
```

> Make sure `ml-service/.env` is configured with `GROQ_API_KEY`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY`, and `RESEND_FROM_EMAIL`.

### 2. Start the Frontend (`frontend`)

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` (Vite proxies API requests to `http://localhost:8000`).

### 3. Seed & Test Sample Support Emails (Optional)

```powershell
cd ml-service
.\.venv\Scripts\python.exe test.py --mode webhook --count 7
```
