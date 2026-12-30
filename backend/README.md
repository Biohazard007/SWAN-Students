# SWAN Nepal student system: API

NestJS 11, TypeORM and MariaDB. Needs Node 20 or newer.

## Upgrade the live system

Do this on a copy first. Plan for a few minutes when nobody is entering data.

1. Back up the database and the `files/` folder.
   `mariadb-dump swannepa_student > backup-before-v2.sql`
2. Upgrade the tables: `mariadb swannepa_student < database/upgrade-v2.sql`
3. Copy `.env.example` to `.env` and fill it in. Make a **new** `JWT_SECRET` with `openssl rand -hex 32`. Set `CORS_ORIGINS` to the address staff open in the browser, or their browsers will be refused.
4. `npm ci && npm run build`
5. Fix the dates. The first command only lists the changes; the second makes them and keeps the originals in `student_dates_backup`.
   `npm run db:clean-dates`, then `npm run db:clean-dates -- --apply`
6. Put the existing `files/` folder next to `dist/`, then `npm run start:prod`. Check `/health`.

To go back: restore the dump and start the old version. Version 1 must not run against the upgraded database, because it alters tables on start.

## New installation

`mariadb swannepa_student < database/schema.sql`, set `ADMIN_CREATE_SECRET` in `.env`, start the API, then create the first admin with `POST /admins/create` (`username`, `password`, `name`, `secretKey`). Blank the secret afterwards. Add everyone else on the Team page.

## Roles

| | Admin | Editor | Viewer |
|---|---|---|---|
| See students, sponsors and student history | yes | yes | yes |
| See caste and health details | yes | yes | no |
| Add, change, archive and restore; upload files; merge sponsors | yes | yes | no |
| Manage the team; see sign-ins and account changes | yes | no | no |

Accounts that exist at the upgrade all become admins. Lower the ones that do not need it.

## Working on it

- `npm run start:dev`, with API docs at `/api` (hidden when `NODE_ENV=production`)
- `npm run db:demo` fills an empty database with invented people: `admin`, `editor` and `viewer`, password `demo-password-1`. Never use it on a public server.
- `npm test` needs a local MariaDB user who may create databases (`TEST_DB_HOST`, `TEST_DB_USER`, `TEST_DB_PASS`). It drops and rebuilds `swan_api_test` only.
- Change tables with a new file in `database/`. Leave `DB_SYNC=false`.
