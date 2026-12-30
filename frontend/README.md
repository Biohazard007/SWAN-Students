# SWAN Nepal student system: web app

Vue 3, Vuetify 3 and Vite. Needs Node 20.19 or newer to build. The result is plain static files.

## Release

1. Check `VITE_API_URL` in `.env.production`. It points to `https://host.swannepal.com`, as version 1 did.
2. `npm ci && npm run build`
3. Upload everything inside `dist/` in place of the old site. Old bookmarks keep working.

Release the API first: this version does not work with the old one.

## Working on it

- `npm run dev` opens on port 8080 and uses the API at `http://localhost:3000`, which needs `CORS_ORIGINS=http://localhost:8080`
- `npm run test:unit`
- `npm run test:e2e` needs the API running on a database filled with `npm run db:demo`, with `TRUST_PROXY=1`, and `npx playwright install chromium` once. The tests add records, so never point them at the live system.

## Where things are

- `src/lib/students.js`: school levels, districts, sponsorship status, record checklist, sponsor matching, CSV export
- `src/lib/fields.js`: every form field, in one place, for both the add and edit forms
- `src/lib/dates.js`: Bikram Sambat conversion
- `src/styles/main.css` and `src/plugins/vuetify.js`: colours and type
