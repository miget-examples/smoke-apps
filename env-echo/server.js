const http = require("http");

const port = process.env.PORT || 5000;

const send = (res, status, body) => {
  res.writeHead(status, { "Content-Type": "text/plain; charset=utf-8" });
  res.end(body);
};

http
  .createServer((req, res) => {
    const { pathname } = new URL(req.url, "http://localhost");

    if (pathname === "/healthz") {
      return process.env.SMOKE_HEALTH_FAIL === "1"
        ? send(res, 500, "unhealthy")
        : send(res, 200, "ok");
    }

    const variable = pathname.match(/^\/env\/(SMOKE_[A-Z0-9_]*)$/);
    if (variable) {
      const value = process.env[variable[1]];
      return value === undefined ? send(res, 404, "unset") : send(res, 200, value);
    }

    return send(res, 200, "smoke-apps env-echo");
  })
  .listen(port, () => console.log(`env-echo listening on ${port}`));
