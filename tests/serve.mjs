// a tiny static file server for local testing, the same files GitHub Pages
// serves. no dependencies. usage: node tests/serve.mjs [port]
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize, resolve } from "node:path";

const root = resolve(process.env.SITE_ROOT || ".");
const port = Number(process.argv[2] || process.env.PORT || 4173);
const types = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8", ".json": "application/json", ".md": "text/markdown; charset=utf-8",
  ".svg": "image/svg+xml", ".webp": "image/webp", ".avif": "image/avif", ".jpg": "image/jpeg", ".png": "image/png",
  ".mp4": "video/mp4", ".woff2": "font/woff2", ".txt": "text/plain; charset=utf-8", ".xml": "application/xml"
};

createServer(async (req, res) => {
  try {
    let path = decodeURIComponent(new URL(req.url, "http://x").pathname);
    // the old github.io address served the site under /portfolio/, so that
    // still works here for comparing against older versions
    if (path === "/portfolio" || path.startsWith("/portfolio/")) path = path.slice("/portfolio".length) || "/";
    let file = normalize(join(root, path));
    if (!file.startsWith(root)) throw new Error("outside root");
    if ((await stat(file)).isDirectory()) file = join(file, "index.html");
    let body = await readFile(file);
    // WebKit obeys "upgrade-insecure-requests" even on http://localhost, so
    // it asks for every file over https, which this server doesn't speak, and
    // the page arrives with no styles or scripts. the live site is https, so
    // this only bites in tests: WEBKIT_LOCAL=1 leaves that one word out of
    // the policy. everything else in the policy still applies
    if (process.env.WEBKIT_LOCAL && extname(file) === ".html") body = body.toString().replace("; upgrade-insecure-requests", "");
    res.writeHead(200, { "Content-Type": types[extname(file)] || "application/octet-stream", "Cache-Control": "no-store" });
    res.end(body);
  } catch {
    // like GitHub Pages, unknown paths get 404.html
    let body = await readFile(join(root, "404.html")).catch(() => "Not found");
    if (process.env.WEBKIT_LOCAL) body = body.toString().replace("; upgrade-insecure-requests", "");
    res.writeHead(404, { "Content-Type": "text/html; charset=utf-8" });
    res.end(body);
  }
}).listen(port, () => console.log(`serving ${root} on http://localhost:${port}`));
