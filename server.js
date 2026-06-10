// Tiny zero-dependency server for the Next action tracker.
// Serves the page and persists state to a JSON file on disk.
//
//   node server.js        then open http://localhost:4321
//
const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = process.env.PORT || 4321;
const DATA_FILE = path.join(__dirname, "next-action-data.json");
const HTML_FILE = path.join(__dirname, "next-action-tracker.html");
const JS_FILE = path.join(__dirname, "next-action-tracker.js");
const ICON_FILE = path.join(__dirname, "favicon.svg");

function readState() {
  try {
    return fs.readFileSync(DATA_FILE, "utf8");
  } catch (e) {
    return JSON.stringify({ active: [], done: [] });
  }
}

function writeState(body) {
  // Validate it's JSON before persisting; write atomically via a temp file.
  JSON.parse(body);
  const tmp = DATA_FILE + ".tmp";
  fs.writeFileSync(tmp, body);
  fs.renameSync(tmp, DATA_FILE);
}

const server = http.createServer((req, res) => {
  if (req.url === "/api/state" && req.method === "GET") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(readState());
    return;
  }

  if (req.url === "/api/state" && req.method === "POST") {
    let body = "";
    req.on("data", chunk => {
      body += chunk;
      if (body.length > 5_000_000) req.destroy(); // guard against runaway payloads
    });
    req.on("end", () => {
      try {
        writeState(body);
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end('{"ok":true}');
      } catch (e) {
        res.writeHead(400, { "Content-Type": "application/json" });
        res.end('{"ok":false,"error":"invalid json"}');
      }
    });
    return;
  }

  if (req.url === "/" || req.url === "/index.html") {
    fs.readFile(HTML_FILE, (err, data) => {
      if (err) { res.writeHead(500); res.end("missing html"); return; }
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      res.end(data);
    });
    return;
  }

  if (req.url === "/next-action-tracker.js") {
    fs.readFile(JS_FILE, (err, data) => {
      if (err) { res.writeHead(500); res.end("missing js"); return; }
      res.writeHead(200, { "Content-Type": "text/javascript; charset=utf-8" });
      res.end(data);
    });
    return;
  }

  if (req.url === "/favicon.svg") {
    fs.readFile(ICON_FILE, (err, data) => {
      if (err) { res.writeHead(404); res.end("missing icon"); return; }
      res.writeHead(200, { "Content-Type": "image/svg+xml; charset=utf-8" });
      res.end(data);
    });
    return;
  }

  res.writeHead(404);
  res.end("not found");
});

server.listen(PORT, () => {
  console.log(`Next action tracker → http://localhost:${PORT}`);
  console.log(`Saving to ${DATA_FILE}`);
});
