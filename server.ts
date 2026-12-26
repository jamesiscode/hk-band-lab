import fs from "node:fs";
import path from "node:path";
import compression from "compression";
import express from "express";

const app = express();

app.disable("x-powered-by");
app.use(compression());

const CSP_POLICY = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "connect-src 'self'",
  "worker-src 'self' blob:",
  "media-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "frame-ancestors 'none'",
].join("; ");

app.use((_req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=()"
  );
  res.setHeader("Content-Security-Policy", CSP_POLICY);
  next();
});

app.get("/api/health", (_req, res) => {
  res.status(200).json({
    ok: true,
    service: "hk-band-lab",
    env: process.env.NODE_ENV || "development",
    timestamp: new Date().toISOString(),
  });
});

app.get("/healthz", (_req, res) => {
  res.status(200).json({ ok: true });
});

const HASHED_ASSET_RE = /-[A-Za-z0-9_-]{8,}\.(js|css|woff2?|ttf)$/;
const UNHASHED_STATIC_RE = /\.(webp|png|svg|ico)$/i;
const NO_CACHE_BASENAMES = new Set([
  "index.html",
  "sw.js",
  "registerSW.js",
  "manifest.webmanifest",
]);

const distDir = path.resolve("dist");
if (fs.existsSync(distDir)) {
  app.use(
    express.static(distDir, {
      setHeaders: (res, filePath) => {
        const base = path.basename(filePath);
        if (base === "manifest.webmanifest") {
          res.setHeader("Content-Type", "application/manifest+json");
        }
        if (
          NO_CACHE_BASENAMES.has(base) ||
          (base.startsWith("workbox-") && base.endsWith(".js"))
        ) {
          res.setHeader("Cache-Control", "no-cache, must-revalidate");
        } else if (
          filePath.includes(`${path.sep}assets${path.sep}`) &&
          HASHED_ASSET_RE.test(base)
        ) {
          res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
        } else if (UNHASHED_STATIC_RE.test(base)) {
          res.setHeader("Cache-Control", "public, max-age=86400");
        }
      },
    })
  );
  app.get("*", (_req, res) => {
    res.setHeader("Cache-Control", "no-cache, must-revalidate");
    res.sendFile(path.join(distDir, "index.html"));
  });
}

app.use(
  (
    err: unknown,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction
  ) => {
    console.error("[hk-band-lab] unhandled server error:", err);
    if (res.headersSent) return;
    res.status(500).json({ error: "Internal server error" });
  }
);

const port = Number(process.env.PORT) || 3000;
app.listen(port, "0.0.0.0", () => {
  console.log(`hk-band-lab server listening on http://0.0.0.0:${port}`);
});
