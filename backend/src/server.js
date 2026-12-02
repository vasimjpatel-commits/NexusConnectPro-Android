"use strict";

const http = require("node:http");
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const { rateLimit } = require("express-rate-limit");
const { ExpressPeerServer } = require("peer");

const PORT = Number.parseInt(process.env.PORT || "3000", 10);
const PEERJS_KEY = process.env.PEERJS_KEY;

if (!Number.isInteger(PORT) || PORT < 1 || PORT > 65535) {
  throw new Error("PORT must be a valid TCP port.");
}
if (!PEERJS_KEY || PEERJS_KEY.length < 24) {
  throw new Error("Set PEERJS_KEY to a random value of at least 24 characters.");
}

const app = express();
const server = http.createServer(app);

app.disable("x-powered-by");
app.set("trust proxy", 1);
app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({
  origin: process.env.CORS_ORIGIN || "*",
  methods: ["GET", "POST", "OPTIONS"],
  credentials: false
}));

const healthLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 60,
  standardHeaders: "draft-8",
  legacyHeaders: false
});

app.get("/", (_req, res) => {
  res.status(200).json({
    service: "Nexus Connect Pro signaling service",
    status: "running",
    health: "/health",
    signalingPath: "/peerjs"
  });
});

app.get("/health", healthLimiter, (_req, res) => {
  res.status(200).json({
    status: "ok",
    service: "nexus-connect-pro-signaling",
    timestamp: new Date().toISOString()
  });
});

const peerServer = ExpressPeerServer(server, {
  path: "/",
  key: PEERJS_KEY,
  proxied: true,
  allow_discovery: false,
  expire_timeout: 5000,
  alive_timeout: 60000
});

peerServer.on("connection", (client) => {
  console.info("[peer] connected", client.getId());
});

peerServer.on("disconnect", (client) => {
  console.info("[peer] disconnected", client.getId());
});

app.use("/peerjs", peerServer);

app.use((_req, res) => {
  res.status(404).json({ error: "Not found" });
});

server.listen(PORT, "0.0.0.0", () => {
  console.info(`Nexus Connect Pro backend listening on 0.0.0.0:${PORT}`);
});

function shutdown(signal) {
  console.info(`Received ${signal}; shutting down.`);
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 10000).unref();
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
