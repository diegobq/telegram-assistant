import http from "node:http";

// ============================================================
// HEALTH ENDPOINT
// ============================================================
// Telegram uses long-polling, so the bot itself doesn't need HTTP. But hosting
// platforms like Railway inject a PORT and require a process to listen on it
// to pass their health checks. This tiny server satisfies that check.

const DEFAULT_PORT = 8080;

export function startHealthServer(
  port = Number(process.env.PORT) || DEFAULT_PORT,
): void {
  const server = http.createServer((req, res) => {
    if (req.url === "/" || req.url === "/health") {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end('{"status":"ok"}');
      return;
    }
    res.writeHead(404);
    res.end();
  });

  server.on("error", (err) => {
    console.error("Health server error:", err.message);
  });

  server.listen(port, () => {
    console.log(`🏥 Health endpoint listening on :${port}`);
  });
}
