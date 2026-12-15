import fs from "node:fs";
import path from "node:path";
import express from "express";

const app = express();

app.use(express.json({ limit: "1mb" }));

app.get("/api/health", (_req, res) => {
  res.status(200).json({
    ok: true,
    service: "hk-band-lab",
    env: process.env.NODE_ENV || "development",
    timestamp: new Date().toISOString(),
  });
});

const distDir = path.resolve("dist");
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get("*", (_req, res) => {
    res.sendFile(path.join(distDir, "index.html"));
  });
}

const port = Number(process.env.PORT) || 3000;
app.listen(port, "0.0.0.0", () => {
  console.log(`hk-band-lab server listening on http://0.0.0.0:${port}`);
});
