# Sweety

Sweety is a personal glucose diary. Record up to four readings per day in mg/dL, edit your history and compare a day with its month to date and the previous calendar month. Sweety provides record keeping only. It gives no medical advice.

![Sweety dashboard with synthetic data](screenshots/03-dashboard.png)

[Sign in](screenshots/01-login.png) · [History](screenshots/06-reading-history.png) · [Mobile](screenshots/11-mobile-dashboard.png) · [All screenshots](screenshots/) · [Three-minute walkthrough](DEMO.md)

## Quick start with Docker

Use Docker with Compose v2. Run the following from the repository root in a POSIX shell. This creates a **new** local configuration once. Keep an existing `.env` if you already have one.

```sh
if [ ! -e .env ]; then
  (umask 077
   sed -e "s/replace_with_local_password/$(openssl rand -hex 16)/g" \
       -e "s/replace_with_a_long_random_secret/$(openssl rand -hex 32)/" \
       .env.example > .env)
fi
docker compose up --build
```

Alternatively, copy `.env.example` to `.env` and replace both placeholders manually. Use the same URL-safe database password in all three places. Set a random JWT secret of at least 32 characters.

In another terminal, optionally load the demo.

```sh
docker compose exec api npm run db:seed
```

Open [Sweety](http://localhost:5173) and use **demo@sweety.example** with **SweetyDemo123!**. A second synthetic patient uses **second@sweety.example** and **SecondDemo123!**. These accounts are strictly for local demos. Register a new account to see the empty state.

[API health](http://localhost:5050/api/health) checks PostgreSQL. The database listens on loopback port 55439. Compose waits for PostgreSQL before starting Express and waits for the API before starting Vite. Express retries transient startup failures and runs idempotent schema creation. `docker compose down` preserves the named volume. Changing the environment file alone cannot change credentials inside an initialized volume.

## Local installation

Use Node.js 24 LTS, npm, PostgreSQL 17 and its command line tools. The root package and lockfile cover both apps. Run `npm ci` and create `.env` as above. With a local PostgreSQL administrator account, create a login and two new databases once.

```sh
createuser --pwprompt sweety_user
createdb --owner=sweety_user sweety
createdb --owner=sweety_user sweety_test
```

Use the password from `.env`. Adjust both database URLs to the local server port, commonly 5432. To use only the Compose database instead, keep 55439 and run `docker compose up -d --wait db` followed once by `docker compose exec db createdb -U sweety_user sweety_test`. Avoid running two copies of the API or frontend on the same ports.

```sh
npm run db:setup
npm run db:seed
npm run dev
```

Seeding is optional. For separate terminals use `npm run server` and `npm run client`. The seed inserts synthetic readings spanning the previous month through today using calendar dates. It leaves conflicts untouched and refuses a non-development environment or an unexpected database host. Repeating it can refill missing demo slots. It never clears the tables.

### Configuration

| Variable                                                     | Purpose                                                                                                                                                           |
| ------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| NODE_ENV                                                     | development for local HTTP. Production requires HTTPS cookies and disables seeding.                                                                               |
| POSTGRES_DB, POSTGRES_USER, POSTGRES_PASSWORD, POSTGRES_PORT | Compose database creation and host port                                                                                                                           |
| DATABASE_URL, TEST_DATABASE_URL                              | Local pg connections. Tests require a distinct database ending in `_test`. Compose builds the API URL for PostgreSQL from its database variables using `db:5432`. |
| PORT, CLIENT_URL                                             | API port 5050 and exact trusted UI origin `http://localhost:5173`                                                                                                 |
| JWT_SECRET, JWT_EXPIRES_IN                                   | Signing secret and lifetime, default one day                                                                                                                      |
| APP_TIMEZONE                                                 | One application calendar, default `Asia/Kolkata`                                                                                                                  |
| VITE_API_URL                                                 | Public API base `http://localhost:5050/api` for the browser                                                                                                       |

Keep the hostname consistent across frontend and backend for cookie handling. Only use public settings with the `VITE_` prefix.

## Structure and design

- `client/src` contains React pages, React Router navigation, native Fetch, reusable dialogs, Tailwind CSS, Lucide icons and Recharts. Vite runs and builds the client.
- `server/src` contains Express routing, session checks, error handling and a node-postgres pool. `server/database` contains [schema SQL](server/database/schema.sql), setup and the seed.
- `shared/validation.js` defines the four slots and input rules for the UI and API.
- `server/tests`, `client/src/ui.test.jsx` and `e2e` contain the API, component and browser suites.

`users` stores an identity key, name, unique normalized email, bcrypt hash and audit timestamps. `readings` stores an identity key, user foreign key, calendar DATE, slot, integer value and audit timestamps. The unique index on `(user_id, reading_date, time_slot)` supports history lookups and prevents concurrent duplicates. A check constraint restricts slots to `morning_fasting`, `after_breakfast`, `after_lunch` and `after_dinner`. Together these rules cap each day at four entries per patient.

The API accepts whole values from 40 to 600 inclusive. This range is an assignment input rule. Dates must be real YYYY-MM-DD calendar dates through today in the configured time zone. The pg date parser preserves date strings. Creation and update times use timestamptz.

## API

Prefix paths with `/api`. Send JSON bodies, the configured `Origin` on writes and the session cookie on private calls. Browser Fetch uses `credentials: "include"`. Responses have `{success:true,data}` or `{success:false,message}`. Success uses 200 or 201. Errors include 400 for validation, 401 for missing authentication, 403 for an untrusted origin, 404 for missing or unowned records, 409 for conflicts, 429 for throttling and 500 for unexpected failures.

| Method and path                            | Input or result                                                                         |
| ------------------------------------------ | --------------------------------------------------------------------------------------- |
| GET /health                                | Database connectivity                                                                   |
| POST /auth/register                        | name, email, password, confirmPassword. Sign in after registration.                     |
| POST /auth/login                           | email and password. Sets the session cookie.                                            |
| GET /auth/me                               | Signed-in profile                                                                       |
| GET /auth/session                          | Current profile or null, calendar day and zone                                          |
| POST /auth/logout                          | Clears cookie                                                                           |
| POST /readings                             | Create a reading with date, timeSlot and value                                          |
| GET /readings                              | Optional date or inclusive from/to, timeSlot, sort=asc/desc, page=1, limit=20 (max 100) |
| GET, PUT, DELETE /readings/:id             | Read, replace all editable fields or delete                                             |
| GET /reports/daily?date=2026-10-15         | October 15 and all slots in order                                                       |
| GET /reports/month-to-date?date=2026-10-15 | October 1 through October 15                                                            |
| GET /reports/monthly?date=2026-10-15       | September 1 through September 30                                                        |
| GET /reports/trend?date=2026-10-15         | Daily means for the selected calendar month                                             |

Example reading body

```json
{ "date": "2026-10-15", "timeSlot": "after_lunch", "value": 142 }
```

History returns `items, page, limit, total, totalPages`. The UI requests 12 per page, newest date first, with chronological slots within each day. Set both date fields to the same date for a single day.

Reports use PostgreSQL MIN, MAX, COUNT and AVG across individual rows. Inclusive boundaries follow calendar months, including leap years. SQL rounds the mean once to one decimal and the UI preserves trailing zeros. Empty periods have count zero and null measurements displayed as dashes. The trend shows gaps on missing dates. Its full-month scope can include dates later than the selected day, unlike the month-to-date card.

![Daily report](screenshots/08-daily-report.png)

## Verification

Install dependencies locally and create the test database as described above. The API tests initialize the separate schema and clean up only their randomly named users. Component tests use jsdom and mocked HTTP.

```sh
npm test
npm run lint
npm run build
```

For Playwright, run the stack on the default project ports, seed it for the current day and keep the demo slots unchanged. Browser tests register synthetic accounts in the running local app. They leave those records in place. Use a local demo database only.

```sh
PLAYWRIGHT_SKIP_BROWSER_GC=1 npx playwright install chromium
npm run e2e
SCREENSHOTS=1 npm run e2e
```

Alternatively set `BROWSER_PATH` to an installed Chromium-compatible executable. The last command replaces the 12 PNGs with captures of the running application. Browser checks cover a new diary, reload, full-day validation, edits, deletion, re-adding, cross-month reports, account isolation, responsive layouts, tooltips and pagination.

## Security and limits

Passwords require at least eight characters and at most 72 UTF-8 bytes. bcrypt uses cost 12. Signed JWTs expire and travel in HttpOnly, SameSite=Strict cookies with Secure enabled in production. Exact-origin write checks protect against CSRF. CORS allows the configured origin. Helmet, small JSON bodies, parameterized SQL and per-IP throttling on registration and login provide additional safeguards. Queries use the authenticated user ID. No endpoint returns a password hash.

This is a local hiring assignment with synthetic examples. The Compose setup runs a development server. Logout clears the browser cookie. A copied token remains valid until expiry. Rate limits live in one process. Schema setup creates missing tables and does not migrate older structures. The app has one calendar zone and one unit. Future improvements could include CSV export, per-user time zones and revocable sessions. A clinical deployment would need a separate privacy, security and operational review.
