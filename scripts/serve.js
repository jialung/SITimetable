/**
 * Local preview server. Serves the project folder on 127.0.0.1 by default.
 * Usage: npm run serve               (port 8765)
 *        PORT=9000 npm run serve
 *        HOST=0.0.0.0 npm run serve  (reachable from your Wi-Fi, e.g. a phone)
 */
import { createReadStream, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(fileURLToPath(new URL("..", import.meta.url)));
const PORT = Number(process.env.PORT) || 8765;
/** 127.0.0.1 unless you ask for more, e.g. HOST=0.0.0.0 to test from a phone on your Wi-Fi. */
const HOST = process.env.HOST || "127.0.0.1";

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".woff2": "font/woff2",
  ".png": "image/png",
  ".webmanifest": "application/manifest+json",
  ".txt": "text/plain; charset=utf-8",
  ".md": "text/plain; charset=utf-8",
};

createServer((request, response) => {
  const path = decodeURIComponent(new URL(request.url, `http://${HOST}`).pathname);
  let file = normalize(join(ROOT, path));
  if (file !== ROOT && !file.startsWith(ROOT + sep)) {
    response.writeHead(403).end();
    return;
  }
  try {
    if (statSync(file).isDirectory()) file = join(file, "index.html");
    statSync(file);
  } catch {
    response.writeHead(404).end("Not found");
    return;
  }
  response.writeHead(200, { "Content-Type": TYPES[extname(file)] ?? "application/octet-stream", "Cache-Control": "no-cache" });
  createReadStream(file).pipe(response);
}).listen(PORT, HOST, () => {
  console.log(`SITimetable on http://${HOST}:${PORT}/`);
  if (HOST !== "127.0.0.1") console.log("Open to your network. Stop it with Ctrl+C when you are done.");
});
