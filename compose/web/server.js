const http = require("http");
const { Client } = require("pg");

const port = process.env.PORT || 5000;

const config = () => {
  const url = new URL(process.env.DATABASE_URL);
  const sslmode = url.searchParams.get("sslmode");
  url.searchParams.delete("sslmode");

  return {
    connectionString: url.toString(),
    ssl: sslmode && sslmode !== "disable" ? { rejectUnauthorized: false } : false,
  };
};

const checkDb = async () => {
  const client = new Client(config());
  await client.connect();
  try {
    return (await client.query("select 1 as ok")).rows[0].ok === 1 ? "db ok" : "db wrong answer";
  } finally {
    await client.end();
  }
};

const send = (res, status, body) => {
  res.writeHead(status, { "Content-Type": "text/plain; charset=utf-8" });
  res.end(body);
};

http
  .createServer(async (req, res) => {
    const { pathname } = new URL(req.url, "http://localhost");
    if (pathname !== "/db") return send(res, 200, "smoke-apps compose web");

    try {
      return send(res, 200, await checkDb());
    } catch (error) {
      return send(res, 500, `db failed: ${error.code || error.message}`);
    }
  })
  .listen(port, () => console.log(`compose web listening on ${port}`));
