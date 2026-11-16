const fs = require("fs");
const http = require("http");
const path = require("path");

const port = process.env.PORT || 5000;

const send = (res, status, body) => {
  res.writeHead(status, { "Content-Type": "text/plain; charset=utf-8" });
  res.end(body);
};

const readFile = (file) => {
  try {
    return fs.readFileSync(file, "utf8");
  } catch (error) {
    return null;
  }
};

const volume = (url) => {
  const dir = process.env.SMOKE_VOLUME_DIR;
  if (!dir) return [404, "unset"];

  const marker = path.join(dir, "smoke-marker");
  const value = url.searchParams.get("write");
  if (value !== null) {
    if (!/^[A-Za-z0-9-]{1,64}$/.test(value)) return [400, "invalid value"];
    fs.writeFileSync(marker, value);
    return [200, value];
  }

  const stored = readFile(marker);
  return stored === null ? [404, "empty"] : [200, stored];
};

http
  .createServer((req, res) => {
    const url = new URL(req.url, "http://localhost");
    const { pathname } = url;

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

    if (pathname === "/file") {
      const file = process.env.SMOKE_SECRET_FILE;
      const content = file ? readFile(file) : null;
      return content === null ? send(res, 404, "unset") : send(res, 200, content);
    }

    if (pathname === "/volume") {
      try {
        return send(res, ...volume(url));
      } catch (error) {
        return send(res, 500, `volume failed: ${error.code || error.message}`);
      }
    }

    return send(res, 200, "smoke-apps env-echo");
  })
  .listen(port, () => console.log(`env-echo listening on ${port}`));
