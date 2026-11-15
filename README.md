# smoke-apps

Small apps used to check deployments on Miget end to end. Each folder is one app; deploy it with the folder as the Project Path (or the compose path for `compose`). Every web process listens on `PORT`, which Miget sets to 5000.

| Folder | Build | What it answers |
|---|---|---|
| `env-echo` | Node buildpack | `/` name, `/env/SMOKE_*` the value of that variable (404 `unset` when missing; only `SMOKE_` variables are printed), `/healthz` `ok`, or 500 when `SMOKE_HEALTH_FAIL=1` |
| `procfile` | Node buildpack, `Procfile` | `web` serves `/`, `worker` logs a heartbeat every 30 s, `release` logs `procfile release ran` |
| `app-json` | Node buildpack, `app.json` | Sets `SMOKE_FROM_APP_JSON`, provisions PostgreSQL and Valkey, runs a postdeploy script. `/db`, `/cache` and `/postdeploy` report each one |
| `dockerfile` | Dockerfile | `/` name |
| `compose` | Compose stack: built `web` plus a managed PostgreSQL | `/` name, `/db` checks the database |
| `static-site` | Static site | `index.html` |
