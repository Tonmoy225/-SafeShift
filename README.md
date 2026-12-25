# SafeShift (EJP-14, Team E)

Workplace safety app. Demo data only.

## Done (checkpoint)
- Sign in as Admin, Safety Officer, Supervisor or Employee
- Employee reports a hazard
- Safety Officer assigns a corrective action to a Supervisor
- Server-side role and site checks

## Pending
Inspections, work permits, training records, dashboard, database, AI agents.

## Run
Needs Node 22.18 or newer.

    npm install
    cp .env.example .env.local   # then edit the values
    npm run dev

Open http://localhost:3000. Demo accounts: pick a role and use your DEMO_PASSWORD.

## Test
    npm test

## Limitation
Data is stored in a local JSON file, so this version is for local use, not serverless hosting.
