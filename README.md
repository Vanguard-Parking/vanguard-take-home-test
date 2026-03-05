# Vanguard Senior Take-Home Test

This project is a parking session review system with a deliberate set of gaps.
Your task is to improve it as if you were preparing it for production use.

## Timebox

- Expected effort: **4-6 hours**
- Stronger submissions may take up to **8 hours** if you add robust reliability features.
- Please prioritize quality of decisions over volume of code.

## Getting Started

### Prerequisites

- Node.js 18+
- npm or yarn

### Setup

```bash
npm run setup    # Install deps, create database, seed data
npm run dev      # Start dev server
```

Open [http://localhost:3000](http://localhost:3000) to see the challenge pages.

### Useful Commands

- `npm run db:studio` - Open Prisma Studio to inspect data
- `npm run db:reset` - Reset database and re-seed

---

## Step 1: Sessions & Validations (Core Correctness)

Navigate to **Sessions & Validations** from the home page.

The current implementation is intentionally under-specified and does not reflect production expectations.

### Required outcomes

1. Implement session validity check (`POST /api/parking-sessions/:id/check`).
2. Improve bulk check behavior so users are not blocked by slow sequential processing.
3. Add clear input validation and structured error responses for API routes.
4. Write tests for business-rule edge cases.

### Business rules to handle explicitly

1. **Overlap matching:** A session is valid when a validation overlaps the session window for the same `lpn` and location.
2. **Grace window:** You may define a grace window, but document it.
3. **Stale data:** If a session was checked at `checkedAt`, and a newer relevant validation arrives after `checkedAt`, the prior decision is stale and must be recomputed.
4. **Out-of-order ingestion:** A session may be checked before related validation records exist.
5. **Ambiguous matches:** If multiple validations match, define deterministic tie-breaking.

---

## Step 2: Workflows (Reliability)

Navigate to **Workflows** from the home page.

Move validation processing into background workflow execution with observable state.

### Required outcomes

1. Process validation jobs automatically in the background.
2. Chain a second stage called **DMV check** after validation stage success.
3. Persist job progress/results and render them on `/workflows`.
4. Introduce random failures and implement retry/backoff behavior.
5. Implement idempotency for job creation to prevent duplicate processing.
6. Define and implement terminal failure handling.

---

## Guidelines

1. Focus on Step 1 before Step 2.
2. Keep changes explainable and production-minded.
3. Be explicit about trade-offs and operational risks.
4. Prefer maintainable boundaries (service layer, validation, typed responses).

## Testing Expectations

You should write the tests as part of your submission.

Minimum recommended coverage:

1. Validation edge cases (overlap, stale data, no match, multiple match).
2. Idempotent enqueue behavior.
3. Retry and terminal failure path.
4. One end-to-end job lifecycle test.

## Submission Notes

See `NOTES.md`, `STEP1.md`, and `STEP2.md` for required write-up sections.

## Technical Stack

- **Framework:** Next.js 16 (App Router)
- **Database:** SQLite with Prisma ORM
- **Styling:** Tailwind CSS
- **UI Components:** Radix UI primitives
