# MailOps Frontend

React + TypeScript + Vite web application for **MailOps**, an AI-assisted support email triage, reply management, and Kanban ticket operations workspace.

## Tech Stack

- **Framework:** React 19, TypeScript, Vite 8
- **Styling & UI:** Tailwind CSS v4, shadcn/ui (`@base-ui/react`), Lucide Icons
- **Charts & Motion:** Recharts, Motion
- **Theming:** Custom Slate & Indigo light/dark palette with `ThemeProvider` (`D` keyboard shortcut or header toggle)

## Workspace Views

- **Dashboard (`#dashboard`):** KPI summary cards (unread emails, open tickets, critical alerts, resolved today), recent emails, and pending tickets.
- **Monitoring (`#monitoring`):** Groq LLM usage, token/latency telemetry, DeBERTa confidence buckets, MiniLM staff match rate, and tag/priority/sentiment distributions.
- **Inbox (`#inbox`):** Two-pane split layout with independent scrolling, compact `Select` filters (Status, Priority, Category), AI analysis (summary, core issue, suggested replies), reply composer, and ticket/escalation/archive actions.
- **Replies (`#replies`):** Two-pane split layout with independent scrolling, AI-assisted vs. manual reply counts, search, and original conversation preview.
- **Tickets (`#tickets`):** Interactive 4-column Kanban board (`Open`, `In Progress`, `Escalated`, `Resolved`) with drag-and-drop, stage arrow controls, staff assignment, compact click-to-expand cards, and custom slim scrollbars.

## Project Structure

```text
src/
├── app/            # Hash routing (routes.ts) and WorkspaceApp shell
├── components/     # Shared UI, sidebar shell, notifications, dashboard/inbox/replies/tickets cards
├── features/       # TypeScript types and metric helpers per domain
├── hooks/          # Data-fetching hooks (dashboard overview, monitoring stats)
├── lib/            # API client, formatters, toast notification store, utilities
├── pages/          # Dashboard, Monitoring, EmailInbox, Replies, TicketsBoard
└── index.css       # Tailwind v4 setup, light/dark theme tokens, custom scrollbar
```

## Getting Started

### 1. Install dependencies

```bash
npm install
```

### 2. Start the development server

Make sure the FastAPI backend (`ml-service`) is running on `http://localhost:8000`. Vite proxies API routes (`/dashboard`, `/monitoring`, `/emails`, `/replies`, `/tickets`, `/staff`, `/analyze`) to `http://localhost:8000` automatically via `vite.config.ts`.

```bash
npm run dev
```

### 3. Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start Vite dev server |
| `npm run build` | Type-check (`tsc -b`) and build production bundle |
| `npm run typecheck` | Run TypeScript type checking (`tsc --noEmit`) |
| `npm run lint` | Run ESLint across the project |
| `npm run format` | Format `.ts` and `.tsx` files with Prettier |
| `npm run preview` | Preview the production build locally |
