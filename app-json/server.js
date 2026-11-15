const http = require("http");
const { createClient } = require("redis");
const { query } = require("./db");

const port = process.env.PORT || 5000;

const ping = async () => {
  const client = createClient({ url: process.env.REDIS_URL });
  await client.connect();
  try {
    return await client.ping();
  } finally {
    await client.quit();
  }
};

const checks = {
  "/db": async () => ((await query("select 1 as ok")).rows[0].ok === 1 ? "db ok" : "db wrong answer"),
  "/cache": async () => ((await ping()) === "PONG" ? "cache ok" : "cache wrong answer"),
  "/postdeploy": async () =>
    (await query("select count(*)::int as runs from smoke_postdeploy")).rows[0].runs > 0
      ? "postdeploy ran"
      : "postdeploy missing",
};

const send = (res, status, body) => {
  res.writeHead(status, { "Content-Type": "text/plain; charset=utf-8" });
  res.end(body);
};

http
  .createServer(async (req, res) => {
    const { pathname } = new URL(req.url, "http://localhost");

    const variable = pathname.match(/^\/env\/(SMOKE_[A-Z0-9_]*)$/);
    if (variable) {
      const value = process.env[variable[1]];
      return value === undefined ? send(res, 404, "unset") : send(res, 200, value);
    }

    const check = checks[pathname];
    if (!check) return send(res, 200, "smoke-apps app-json");

    try {
      return send(res, 200, await check());
    } catch (error) {
      return send(res, 500, `${pathname.slice(1)} failed: ${error.code || error.message}`);
    }
  })
  .listen(port, () => console.log(`app-json listening on ${port}`));
