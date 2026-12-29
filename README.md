# Pit Wall: full-stack F1 analytics dashboard

Next.js + TypeScript frontend, FastAPI + SQLite backend. Data: Jolpica F1 API (the Ergast successor) and the BBC Sport F1 RSS feed.

## 1. Install
Python 3.10+, Node.js (current LTS), Git, VS Code.

## 2. Run the backend
    cd backend
    python -m venv .venv
    source .venv/bin/activate      # Windows: .venv\Scripts\activate
    pip install -r requirements.txt
    uvicorn main:app --reload
Test at http://localhost:8000/docs

## 3. Run the frontend (second terminal, from the project root)
    npx create-next-app@latest web --ts --app --eslint --no-tailwind --no-src-dir --use-npm
    cp frontend/app/page.tsx frontend/app/globals.css web/app/
    cd web
    npm install recharts
    npm run dev
On Windows, copy the two files by hand. Accept the defaults for any other question. Open http://localhost:3000. Then delete the `frontend` folder and use `web`.

## 4. How it works
Browser -> Next.js -> FastAPI -> SQLite cache -> Jolpica / BBC.
The cache keeps you within Jolpica's rate limits and serves old data if the source is down.

## 5. GitHub
Create `.gitignore` in the root:
    .venv/
    node_modules/
    .next/
    cache.db
    .env*
    __pycache__/
create-next-app may start its own Git repo inside `web`; delete `web/.git` first. Then:
    git init && git add . && git commit -m "F1 analytics dashboard"
Create an empty repo on GitHub and follow its "push an existing repository" commands.

## 6. Deploy
Backend (e.g. Render): root `backend`, build `pip install -r requirements.txt`, start `uvicorn main:app --host 0.0.0.0 --port $PORT`.
Frontend (e.g. Vercel): root `web`, variable NEXT_PUBLIC_API_URL = your backend URL.
Then set FRONTEND_URL on the backend to the Vercel URL (no trailing slash).
Free hosts may sleep or wipe the SQLite file; it is only a cache.

## 7. Make it yours before showcasing
Read every line, then add one or two features: compare two drivers, pytest tests for the points calculation, or a track map. Add screenshots to this README.

## 8. Resume (use only once it runs and is true)
**Pit Wall, F1 Analytics Dashboard** | Next.js, TypeScript, FastAPI, SQLite
- Built a full-stack dashboard showing standings, schedules, qualifying and race results, and news.
- Designed a REST API with SQLite caching and stale-data fallback for external sources.
- Visualised driver points progression across a season, including sprint points.

## 9. LinkedIn
Add it under Profile > Projects with the live link and repo. Then post a 30-60 second screen recording:

> I built Pit Wall, a full-stack Formula 1 dashboard, to keep tabs on the sport and practise end-to-end development.
> Stack: Next.js, TypeScript, FastAPI, SQLite.
> The most interesting problem was [your real experience here].
> Live demo: [link] | Code: [link]
> Feedback welcome! #Python #NextJS #WebDevelopment #Formula1

This is an unofficial fan project, not affiliated with Formula 1.
