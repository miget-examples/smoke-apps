const http = require("http");

const port = process.env.PORT || 5000;

http
  .createServer((req, res) => {
    res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("smoke-apps dockerfile");
  })
  .listen(port, () => console.log(`dockerfile listening on ${port}`));
