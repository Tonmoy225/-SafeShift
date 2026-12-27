# SafeShift

Workplace safety app: hazard reports, corrective actions, work permits, inspections, training records, a dashboard and two bounded AI assistants. Demo data only.

## Run (Node 22.18+)

    npm install
    cp .env.example .env.local    # set SESSION_SECRET and DEMO_PASSWORD
    npm run dev                   # http://localhost:3000
    npm test && npm run build && npm run typecheck

Demo logins: choose Admin, Safety Officer, Supervisor or Employee and use DEMO_PASSWORD.

## Stack
Next.js App Router, TypeScript, Server Actions, MongoDB (or a local JSON file), OpenRouter.

## Architecture

```mermaid
flowchart LR
  UI[Page] --> A[Session + role + site] --> T[Scoped read tool] --> Q[Quota] --> G[AI gateway] --> V[Schema + evidence check] --> R[Result]
  G -. failure or AI off .-> F[Code-built fallback] --> R
```

## Data

```mermaid
erDiagram
  USER ||--o{ HAZARD : reports
  HAZARD ||--o| ACTION : has
  USER ||--o{ PERMIT : requests
  USER ||--o{ TRAINING : completes
  USER ||--o{ INSPECTION : performs
```

Records are kept in one state document. Users are fixed demo accounts.

## Server rules
- Nobody approves their own permit.
- Writes check role and site.
- AI cannot write, approve, close or judge severity.

## Demo (60–90 seconds)
Employee drafts and submits a hazard. Supervisor requests a permit and self-approval is rejected. Officer approves it, assigns an action and generates the brief.

## Limitations
MongoDB and a successful live AI call are not yet tested. Training requirements per permit are not built.
