# Klient: frontend

The React web app for [Klient](../README.md). It talks to the Laravel API in [`../backend`](../backend).

## Setup

You need Node 20+ and the API running (see the [backend README](../backend/README.md)).

```bash
npm install
echo "VITE_API_URL=http://127.0.0.1:8000/api" > .env
npm run dev          # http://localhost:5173
```

| Variable | What it is |
| --- | --- |
| `VITE_API_URL` | Base URL of the Klient API, ending in `/api` |

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` | Build for production into `dist/` |
| `npm run preview` | Serve the production build |
| `npm run lint` | Run ESLint |

## How it is built

- **React 19 + React Router 7**; every page is loaded lazily, so the first load stays small
- **Tailwind CSS** with a light and a dark theme
- **Axios** instance that adds the token and sends expired sessions back to the login page
- Shared helpers for money (`Intl` formatting), dates, CSV export and file downloads
- The task board uses native HTML5 drag and drop with optimistic updates, and arrow keys as a keyboard alternative

```
src/
  api/          one module per API resource, plus the Axios instance
  components/   layout (sidebar, top bar, command palette), invoices, tasks, shared UI
  context/      auth and theme
  pages/        one file per route
  utils/        money, dates, CSV export, downloads, error messages
```

## Deploying to Vercel

Import the repository in Vercel, set **Root Directory** to `frontend`, and add `VITE_API_URL` pointing to the deployed API. `vercel.json` sends every route to `index.html` so deep links work.
