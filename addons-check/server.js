const http = require("http");
const mysql = require("mysql2/promise");
const { Client } = require("pg");
const { createClient } = require("redis");

const port = process.env.PORT || 5000;

const withoutSslMode = (raw) => {
  const url = new URL(raw);
  const sslmode = url.searchParams.get("sslmode");
  url.searchParams.delete("sslmode");
  return { url: url.toString(), ssl: Boolean(sslmode && sslmode !== "disable") };
};

const checks = {
  postgres: async (raw) => {
    const { url, ssl } = withoutSslMode(raw);
    const client = new Client({ connectionString: url, ssl: ssl ? { rejectUnauthorized: false } : false });
    await client.connect();
    try {
      return (await client.query("select 1 as ok")).rows[0].ok === 1;
    } finally {
      await client.end();
    }
  },
  valkey: async (raw) => {
    const client = createClient({ url: raw });
    await client.connect();
    try {
      return (await client.ping()) === "PONG";
    } finally {
      await client.quit();
    }
  },
  mysql: async (raw) => {
    const connection = await mysql.createConnection(raw);
    try {
      const [rows] = await connection.query("select 1 as ok");
      return rows[0].ok === 1;
    } finally {
      await connection.end();
    }
  },
};

const markers = {
  postgres: async (raw, value) => {
    const { url, ssl } = withoutSslMode(raw);
    const client = new Client({ connectionString: url, ssl: ssl ? { rejectUnauthorized: false } : false });
    await client.connect();
    try {
      await client.query("create table if not exists smoke_marker (id int primary key, value text not null)");
      if (value !== null) {
        await client.query(
          "insert into smoke_marker (id, value) values (1, $1) on conflict (id) do update set value = excluded.value",
          [value],
        );
      }
      const { rows } = await client.query("select value from smoke_marker where id = 1");
      return rows.length ? rows[0].value : null;
    } finally {
      await client.end();
    }
  },
};

const defaults = { postgres: "DATABASE_URL", valkey: "REDIS_URL", mysql: "DATABASE_URL" };

const send = (res, status, body) => {
  res.writeHead(status, { "Content-Type": "text/plain; charset=utf-8" });
  res.end(body);
};

http
  .createServer(async (req, res) => {
    const url = new URL(req.url, "http://localhost");
    const match = url.pathname.match(/^\/(check|marker)\/(postgres|valkey|mysql)$/);
    if (!match) return send(res, 200, "smoke-apps addons-check");

    const [, action, kind] = match;
    if (action === "marker" && !markers[kind]) return send(res, 404, `no ${kind} marker`);
    const write = url.searchParams.get("write");
    if (action === "marker" && write !== null && !/^[A-Za-z0-9-]{1,64}$/.test(write)) {
      return send(res, 400, "write must be 1-64 letters, digits or dashes");
    }
    const requested = url.searchParams.get("var");
    if (requested !== null && !/^[A-Z][A-Z0-9_]*_URL$/.test(requested)) return send(res, 400, "var must name a *_URL variable");

    const own = Object.keys(process.env).sort().find((name) => name.startsWith(`${kind.toUpperCase()}_`) && name.endsWith("_URL"));
    const variable = requested || own || defaults[kind];
    const raw = process.env[variable];
    if (!raw) return send(res, 404, `${variable} unset`);

    try {
      if (action === "marker") {
        const marker = await markers[kind](raw, write);
        return marker === null ? send(res, 404, "no marker") : send(res, 200, marker);
      }
      return (await checks[kind](raw))
        ? send(res, 200, `${kind} ok`)
        : send(res, 500, `${kind} wrong answer`);
    } catch (error) {
      return send(res, 500, `${kind} failed: ${error.code || "error"}`);
    }
  })
  .listen(port, () => console.log(`addons-check listening on ${port}`));
