import { createServer } from "node:http";
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createDifyApiMiddleware } from "../server/difyApi.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const dist = path.join(root, "dist");
const port = Number(process.env.PORT || 3847);
const api = createDifyApiMiddleware();

const mime = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".json": "application/json",
  ".png": "image/png",
  ".ico": "image/x-icon",
};

createServer((req, res) => {
  api(req, res, () => {
    const url = new URL(req.url || "/", `http://127.0.0.1:${port}`);
    let filePath = path.join(dist, url.pathname === "/" ? "index.html" : url.pathname);
    if (!filePath.startsWith(dist)) {
      res.statusCode = 403;
      res.end("Forbidden");
      return;
    }
    if (!existsSync(filePath) || !path.extname(filePath)) {
      filePath = path.join(dist, "index.html");
    }
    if (!existsSync(filePath)) {
      res.statusCode = 404;
      res.end("Not found");
      return;
    }
    const ext = path.extname(filePath);
    res.setHeader("Content-Type", mime[ext] || "application/octet-stream");
    res.end(readFileSync(filePath));
  });
}).listen(port, "0.0.0.0", () => {
  console.log(`Dify chat desk listening on http://0.0.0.0:${port}`);
});
