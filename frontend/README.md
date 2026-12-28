# Nexthire frontend

React + TypeScript app scaffolded with Vite. Tailwind CSS is enabled through its Vite plugin; the visual components use small local patterns with shadcn-style controls and no additional component library.

## Run locally

1. In `AI hiring platform/backend`, start the existing API with `uvicorn main:app --reload` (default `http://localhost:8000`).
2. In this `frontend` folder, run `npm install` once, then `npm run dev`.
3. Open the local URL printed by Vite. Its development proxy forwards `/jobs` to the API on port 8000.

To point the app at another API origin, copy `.env.example` to `.env.local`, set `VITE_API_URL` to that origin, and restart Vite. A separately hosted frontend and API will need matching CORS configuration on the API host.

## What is connected

- Job listing, creation, editing, and deletion use the implemented `GET /jobs`, `POST /jobs`, and `PUT`/`DELETE /jobs/{id}` endpoints.
- Role selection is frontend-only. Candidate applications and uploaded resume names are kept only in the current browser session.
- Scheduling, interview history/transcripts, analytics, suitability recommendations, resume analysis, and AI question generation are clearly marked pending or simulated. The practice interview uses five fixed demo prompts and records response durations in memory; it does not call an AI service.

## Verify a local build

Run `npm run build` from this folder. For a UI/API smoke check, start the backend and Vite, then use recruiter mode to create, edit, and delete a job; switch to candidate mode and confirm the job is searchable and can be saved as a session-only application. The backend has no application or interview endpoints, so those flows remain labelled previews.
