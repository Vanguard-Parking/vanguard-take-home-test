# Vanguard Take-Home Test

Welcome! This project is a lightweight parking session review system.

## Getting Started

### Prerequisites

- Node.js 18+
- npm or yarn

### Setup

```bash
npm run setup    # Install deps, create database, seed data
npm run dev      # Start dev server
```

Open [http://localhost:3000](http://localhost:3000) to see the challenges.

### Useful Commands

- `npm run db:studio` - Open Prisma Studio to inspect data
- `npm run db:reset` - Reset database and re-seed

---

## Step 1: Sessions & Validations

Navigate to **Sessions & Validations** from the home page.

**The Problem:** Users report the bulk validity check is slow and they often have to wait for results.

**Your Tasks:**

- Implement the session validity check. The endpoint currently returns a `501 Not Implemented` response.
- Investigate why bulk checks feel slow and improve it if you have time.

---

## Step 2: Workflows (Open-Ended)

Navigate to **Workflows** from the home page.

**The Problem:** Validations are triggered manually today. We want to process them in the background and monitor progress.

**Your Tasks:**

- Choose a background processing approach. There is **no single right answer**.
- Process jobs automatically in the background.
- After the first job completes, enqueue a second job called **DMV check**.
- The DMV check should return the owner's name and address (exact data structure is undefined).
- Show the jobs that ran and their results on the `/workflows` page.
- Introduce a random error in the job execution and decide how you want to handle it.

---

## Guidelines

- **Focus on Step 1 before moving to Step 2.**
- You do **not** have to solve every problem. We care more about how you think.
- Keep your changes small and clear. Quality beats quantity.

## Submission Notes

See `NOTES.md` for how to share your answers. When finished, send the repo to your interviewer.

## Technical Stack

- **Framework:** Next.js 16 (App Router)
- **Database:** SQLite with Prisma ORM
- **Styling:** Tailwind CSS
- **UI Components:** Radix UI primitives

## Questions?

If you have questions about the requirements, reach out to your interviewer.
