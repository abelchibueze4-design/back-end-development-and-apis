import http from "http";
import fs from "fs";
import path from "path";
import { WebSocketServer, WebSocket } from "ws";

const PORT = 3001;

const server = http.createServer((req, res) => {
  if (req.url === "/script.js") {
    const scriptPath = path.join(import.meta.dirname, "public", "script.js");
    fs.readFile(scriptPath, (err, data) => {
      if (err) {
        res.writeHead(500);
        return res.end("Error loading script.js");
      }
      res.writeHead(200, { "Content-Type": "application/javascript" });
      res.end(data);
    });
    return;
  }

  const indexPath = path.join(import.meta.dirname, "public", "index.html");
  fs.readFile(indexPath, (err, data) => {
    if (err) {
      res.writeHead(500);
      return res.end("Error loading index.html");
    }
    res.writeHead(200, { "Content-Type": "text/html" });
    res.end(data);
  });
});

const wss = new WebSocketServer({ server });

function broadcast(payload) {
  const message = JSON.stringify(payload);
  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(message);
    }
  });
}

wss.on("connection", (socket, req) => {
  const username =
    new URL(req.url, "http://localhost").searchParams.get("username") ||
    "Anonymous";

  broadcast({ type: "system", text: `${username} joined` });

  socket.on("message", (data) => {
    const { username: sender, text } = JSON.parse(data.toString());
    broadcast({ type: "chat", username: sender || username, text });
  });

  socket.on("close", () => {
    broadcast({ type: "system", text: `${username} left` });
  });
});

server.listen(PORT, () => {
  console.log(`Chat server running at http://localhost:${PORT}`);
});