# SWAN student system

- `backend/`: the API (NestJS, MariaDB)
- `frontend/`: the web app (Vue, Vuetify)

Each folder has its own README with setup and release steps.

This repository must never hold real student records, database dumps or `.env` files.

## Demo on Vercel

Two projects deploy from this repository, one per folder.

| | API | Web app |
|---|---|---|
| Root directory | `backend` | `frontend` |
| Build command | `npm run build && node database/vercel-demo.js` | default |
| Settings | `JWT_SECRET`, `DEMO_PASSWORD`, `CORS_ORIGINS`, `TRUST_PROXY=1` | `VITE_API_URL`, `VITE_DEMO=true` |
| Connected | TiDB Cloud, private Blob store | |

The first API build with a database fills it with invented students. Later builds leave it alone.
