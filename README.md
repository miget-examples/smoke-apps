# smoke-apps

Small apps used to check deployments on Miget end to end. Each folder is one app; deploy it with the folder as the Project Path (or the compose path for `compose`). Every web process listens on `PORT`, which Miget sets to 5000.

| Folder | Build | What it answers |
|---|---|---|
| `env-echo` | Node buildpack | `/` name, `/env/SMOKE_*` the value of that variable (404 `unset` when missing; only `SMOKE_` variables are printed), `/healthz` `ok`, or 500 when `SMOKE_HEALTH_FAIL=1`, `/file` the content of the file named by `SMOKE_SECRET_FILE`, `/volume?write=<value>` and `/volume` a marker kept in the directory named by `SMOKE_VOLUME_DIR` |
| `procfile` | Node buildpack, `Procfile` | `web` serves `/`, `worker` logs a heartbeat every 30 s, `release` logs `procfile release ran` |
| `app-json` | Node buildpack, `app.json` | Sets `SMOKE_FROM_APP_JSON`, provisions PostgreSQL and Valkey, runs a postdeploy script. `/db`, `/cache` and `/postdeploy` report each one |
| `addons-check` | Node buildpack | `/check/postgres`, `/check/valkey`, `/check/mysql` connect through the add-on's own `<TYPE>_*_URL` variable, or `DATABASE_URL` / `REDIS_URL`, or the `*_URL` named by `?var=`, and answer `<type> ok`; values are never printed. `/marker/postgres?write=<value>` stores a marker in table `smoke_marker` and `/marker/postgres` reads it back (404 `no marker`), to check a restore |
| `dockerfile` | Dockerfile | `/` name |
| `compose` | Compose stack: built `web` plus a managed PostgreSQL | `/` name, `/db` checks the database |
| `static-site` | Static site | `index.html` |
