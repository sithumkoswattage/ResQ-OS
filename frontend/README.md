# ResQ-OS frontend

Vue 3 single-page app for dispatchers, field units and administrators. Built with Vite, Vue Router, Tailwind CSS and Leaflet maps.

## Run locally

Start the backend first (see the [main README](../README.md)), then:

```bash
npm install
npm run dev
```

| Command | What it does |
|---|---|
| `npm run dev` | Starts the development server |
| `npm run build` | Builds the production files into `dist/` |
| `npm run preview` | Serves the production build locally |

The API address defaults to `/api`. Set `VITE_API_URL` to use a different one.

## Structure

- `src/views`: pages, with the admin console in `src/views/admin`
- `src/layouts`: dispatcher and admin page layouts
- `src/components`: shared components such as the sidebars and navbar
- `src/services`: API client, session, live updates and helpers
- `src/router`: routes

In production the app is served by nginx (`Dockerfile`, `nginx.conf`). The API is described in the [API contract](../docs/API_CONTRACT.md).
