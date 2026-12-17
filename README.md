# ResQ-OS

ResQ-OS is an emergency response and resource dispatch platform. Dispatchers record incidents, see which response units are free, and send the nearest one. Field units receive the dispatch on their phone and report progress, and everyone sees the changes live.

**Live site:** http://resqos-kxkqi.indiasouthcentral.cloudapp.azure.com (only while the Azure VM is running)

## User roles

| Role | What they do | Page after sign-in |
|---|---|---|
| **Administrator** | Manages accounts and units, sees who is online, reads the activity log. Can also use every dispatcher page. | `/admin` |
| **Dispatcher** | Records incidents, manages units, dispatches and releases them, follows alerts and the live map. | `/dispatcher` |
| **Field unit** (responder) | Goes on and off duty, receives dispatches, shares location, reports progress. | `/field` |

There is one sign-in page for everyone; the account's role decides where you land.

## Main features

- **Incidents:** create an incident by clicking the map, set its priority, and resolve it. Resolving releases its assigned units.
- **Nearest-unit dispatch:** available units are ranked by distance or drive time. A unit that is already dispatched must be released before it can be assigned again.
- **Crews:** one or more people can operate a unit. Each goes on or off duty separately, and a crewed unit is available only while someone is on duty.
- **Field progress:** accept, arrive on scene, complete.
- **Command Center:** live map of active incidents and units.
- **Alerts and live updates:** pages update without refreshing, using Server-Sent Events.
- **Administration:** account and unit management, suspensions that take effect immediately, and an audit log of sign-ins, dispatches and changes.
- **Security:** hashed passwords, 8-hour JWT sessions, role checks on every protected endpoint, rate-limited sign-in and sign-up, security headers, and a list of allowed origins.

## Technology

| Part | Tools |
|---|---|
| Frontend | Vue 3, Vite, Vue Router, Tailwind CSS, Leaflet with OpenStreetMap |
| Backend | Node.js 22, Express 5, Mongoose, JSON Web Tokens |
| Database | MongoDB 7 |
| Containers | Docker, Docker Compose, nginx, Docker Hub |
| CI/CD | Jenkins, Terraform, Ansible |
| Hosting | Microsoft Azure (Ubuntu VM) |

## Run with Docker

You need Git and Docker with the Compose plugin. From the project folder, in Bash:

```bash
echo "JWT_SECRET=$(openssl rand -hex 32)" > .env   # once; .env is not committed
docker compose up --build -d
```

Open http://localhost:8090. On a new database, choose **Create the first administrator account**.

| Address | Service |
|---|---|
| http://localhost:8090 | Application |
| http://localhost:5000/api/health | Backend health check |
| `localhost:27017` | MongoDB, reachable from this computer only |

Stop with `docker compose down`. Data is kept in the `mongo-data` volume; `docker compose down -v` deletes it.

For sample incidents, units and logins, see the [demo guide](docs/DEMO.md).

## Run for development

You need Node.js 22 and a MongoDB server on port 27017.

```bash
# Terminal 1: backend on http://localhost:5000
cd backend
cp .env.example .env      # then set JWT_SECRET (16+ characters)
npm install
npm run seed:initial      # optional: sample incidents and units
npm start
```

```bash
# Terminal 2: frontend on http://localhost:5173
cd frontend
npm install
npm run dev
```

The frontend calls `/api`, which the development server forwards to the backend. Set `VITE_API_URL` to use another address. All backend settings are described in [`backend/.env.example`](backend/.env.example).

## Accounts

- **First administrator:** on a database with no accounts, the sign-in page offers to create one. This closes permanently once it has been used. If other accounts already exist, use the command below instead.
- **Sign-up:** the **Create one** link lets anyone create a dispatcher or field unit account, never an administrator.
- **Field units:** an administrator or dispatcher links the account to a unit before that person can go on duty.
- There are no default usernames or passwords.

Accounts can also be created from the command line:

| Command (in `backend`) | Creates |
|---|---|
| `npm run create:admin` | Administrator |
| `node createDispatcher.js` | Dispatcher |
| `npm run create:responder` | Field unit |

With Docker, use `docker compose exec backend node createAdmin.js`.

## Tests

```bash
cd backend
npm test
```

This skips the API tests that need a database. To run everything, set `TEST_MONGO_URI`:

```bash
TEST_MONGO_URI=mongodb://localhost:27017 npm test
```

In PowerShell: `$env:TEST_MONGO_URI = "mongodb://localhost:27017"; npm test`

The tests use a temporary database and delete it afterwards. Jenkins runs the full set on every CI build.

## CI/CD and deployment

![CI/CD pipeline](docs/cicd-diagram.png)

Both Jenkins jobs are started by hand:

1. **CI (`ResQ-OS-CI`)** runs the backend tests, builds the backend and frontend images, and pushes them to Docker Hub tagged with the build number. A failed test stops the build.
2. **CD (`ResQ-OS-CD`)** takes that build number, checks the images and configuration files, and plans the Azure infrastructure with Terraform. After a person approves the plan, Terraform applies it, Ansible sets up the VM and starts the containers, and Jenkins checks the public address.

The VM runs three containers: `frontend` (nginx), `backend` and `mongo`. Only the frontend is open to the internet. Setup steps, credentials and parameters are in the [deployment guide](deploy/README.md).

## API overview

Every endpoint except sign-in, sign-up, first-run setup and the health check requires a signed-in user. These are the main endpoints for dispatchers and administrators:

| Endpoint | Purpose |
|---|---|
| `GET /api/command-center/overview` | Active incidents, unit positions and totals |
| `GET, POST /api/incidents` | List or create incidents |
| `GET, PATCH /api/incidents/:id` | Read, update or resolve an incident |
| `GET /api/incidents/:id/nearby-resources` | Available units, nearest first (`routing=true` ranks by drive time) |
| `GET, POST /api/resources` | List or create units |
| `PATCH, DELETE /api/resources/:id` | Edit or remove a unit that is not dispatched |
| `PATCH /api/resources/:id/assignment` | Dispatch or release a unit |
| `GET /api/alerts` | List alerts (`status=all\|read\|unread`, `category=all\|incidents\|resources`) |
| `PATCH /api/alerts/:id/read`, `PATCH /api/alerts/read-all` | Mark alerts as read |

Field unit, administrator and live-update endpoints are in the [API contract](docs/API_CONTRACT.md).

## Known limitations

- The live site uses HTTP. Browsers share location only on `localhost` or HTTPS, so live GPS does not work there.
- Map tiles and drive times need an internet connection. If routing is unavailable, the app uses straight-line estimates. The default routing server is a public demo; set `ROUTING_URL` for real use.

## Project structure

| Folder | Contents |
|---|---|
| `frontend/` | Vue application and nginx configuration |
| `backend/` | API, database models, tests and setup scripts |
| `jenkins/` | CI and CD pipelines, and an image for running Jenkins locally |
| `deploy/` | Terraform, Ansible and the production Compose file |
| `docs/` | Demo guide, API contract, frontend task list and CI/CD diagram |
