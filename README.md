# ResQ-OS
Emergency Response and Resource Dispatch Platform

## Dispatcher resources and Command Center

The dispatcher Resources, Incidents, and Command Center pages use the authenticated backend API and MongoDB. Start the backend with `npm start` from `backend` and the frontend with `npm run dev` from `frontend`. Configure the backend's `MONGO_URI` and `JWT_SECRET`; the frontend calls `/api`, which the dev server forwards to `http://localhost:5000`, and this can be overridden with `VITE_API_URL`.

## Account registration

**First-run setup:** on a brand-new database with no accounts, the login page shows "Create the first administrator account" (`/register`). It creates one admin and then closes for good (`GET /api/auth/setup-status`, `POST /api/auth/setup`); after that, admins add other accounts from the admin console.

**Sign-up:** the login page's "Create one" link (`/register`) lets anyone create a **dispatcher** account (lands on the dashboard) or a **field unit** account (an admin then links it to a unit).

`POST /api/auth/register` is public and accepts `role: "dispatcher"` or `"responder"` (the default). `admin` is always rejected. There are no default credentials. A trusted administrator can provision a dispatcher account by running `node createDispatcher.js` from `backend`; the script hashes the password before saving it.

Dispatcher API endpoints (all require a dispatcher bearer token):

- `GET /api/command-center/overview` returns active incidents, resource positions, and availability totals.
- `GET|POST /api/incidents` lists incidents or creates one. `GET /api/incidents/:id` reads a single incident; `PATCH /api/incidents/:id` updates it. Resolving an incident releases its assigned resources.
- `GET|POST /api/resources` lists or creates response units. `PATCH /api/resources/:id` updates an unassigned unit, `PATCH /api/resources/:id/assignment` dispatches or releases it, and `DELETE /api/resources/:id` removes an unassigned unit.
- `GET /api/alerts?status=all|read|unread&category=all|incidents|resources` lists the current dispatcher’s alerts. `PATCH /api/alerts/:id/read` acknowledges an alert; `PATCH /api/alerts/read-all` marks all current alerts read. Incident and resource changes generate alerts automatically, and the current state of existing records is added to the feed once when the backend starts for the first time.

Incidents and resources require latitude and longitude in decimal degrees so they can be plotted. The Command Center map uses OpenStreetMap tiles and needs an internet connection to display the map background.

### Load initial sample records

For a local development database, run `npm run seed:initial` from `backend` to populate the dashboard with four initial incidents and five response units. The command is repeatable, preserves existing records, and only connects to a local MongoDB server. It does not create or change dispatcher accounts.


## Field units, live updates and routing

- Responder accounts operate one unit each. Create one with `npm run create:responder` (from `backend`), or register one publicly and have a dispatcher link it with `PUT /api/resources/:id/operator`. `DEMO_RESPONDER_PASSWORD=<password> npm run seed:responders` creates a login per seeded unit (local databases only).
- Units report availability and position through `/api/me/*`; a unit is "online" when it pinged within the last 60 seconds.
- `GET /api/incidents/:id/nearby-resources` ranks available units for an incident (add `routing=true` for drive-time ranking). Routes use an OSRM-compatible service: set `ROUTING_URL` (the public demo server is for light development only); on failure the API falls back to straight-line estimates.
- Live updates use Server-Sent Events (`/api/stream`, ticket flow described in `API_CONTRACT.md`).
- Backend configuration is documented in `backend/.env.example`. The API sends security headers, rate-limits login and registration, and only allows the origins listed in `CORS_ORIGINS`.
- Run everything with `JWT_SECRET=<random> docker compose up --build` (app on http://localhost:8080). Tests: `npm test` in `backend` (set `TEST_MONGO_URI` to include the database integration tests).
- API reference: [API_CONTRACT.md](API_CONTRACT.md). Frontend work list: [FRONTEND_TASKS.md](FRONTEND_TASKS.md).

## Deployment

Jenkins builds the Docker images and deploys them to an Azure VM with Terraform and Ansible. See the [deployment guide](deploy/README.md) and the [CI/CD pipeline diagram](docs/cicd-diagram.png).

## Administrator account

- Third account type next to dispatcher and field unit. Create the first one with `npm run create:admin` (from `backend`; in Docker: `docker run -it --rm --network host -e MONGO_URI=mongodb://localhost:27017/resqos <backend-image> node createAdmin.js`). Admins can then create dispatcher/field/admin accounts from the console, so `createDispatcher.js` is no longer required.
- Admin console (`/admin`): live overview (who is online, live activity feed), account management (create, role, suspend/reactivate, password reset), unit management (register, link operators, suspend/reactivate, remove) and a filterable activity log. A field account is created together with a new unit (a solo officer) or added to an existing unit (a crew); each person goes on and off duty from the field screen, and a unit is online while anyone on its crew is on duty. Admins can also open the dispatcher pages.
- Every sign-in, dispatch, change and admin action is written to the audit log. Suspensions take effect immediately: the account is checked on every request and its live streams are closed.
- The login page no longer has a Dispatcher / Field Unit switch: the account's role decides where you land.
