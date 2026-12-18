# IncidentBoard

A lightweight incident tracker for small engineering teams: log outages, assign owners, move them
through a controlled lifecycle, and see how fast the team resolves them.

> Work in progress. The full README (features, architecture, setup, Code0 usage) is written in Phase 12.

## Quick start

```bash
npm install
cp server/.env.example server/.env   # then edit JWT_SECRET
npm run dev                          # server on :5001, client on :5173
```

Requires Node 20+ and a running MongoDB (local or Atlas).
