import http from "http";
import fs from "fs";
import { WebSocketServer } from "ws";
import { SocketAddress } from "net";
import { runInNewContext } from "vm";
import { CLIENT_RENEG_WINDOW } from "tls";

const PORT = 3001;

const server = http.createServer((req, res) => {
  // Handle different file types
  if (req.url === "/script.js") {
    fs.readFile("./public/script.js", (err, data) => {
      if (err) {
        res.writeHead(404);
        res.end("Script not found");
        return;
      }
      res.writeHead(200, { "Content-Type": "application/javascript" });
      res.end(data);
    });
    return;
  }

  fs.readFile("./public/index.html", (err, data) => {
    if (err) {
      res.writeHead(404);
      res.end("File not found");
      return;
    }
    res.writeHead(200, { "Content-Type": "text/html" });
    res.end(data);
  });
});

const wss = new WebSocketServer({ server });

wss.on("connection", (socket, req) => {
  const username =
    new URL(req.url, "http://localhost").searchParams.get("username") ||
    "Anonymous";
  console.log('Client connected', username)

  // Broadcast message
  setTimeout(() => {
  wss.clients.forEach(client => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(
        JSON.stringify({ type: "system", text: `${username} joined` }),
        
      );
    }
  });
}, 600)

  // Handle incoming messages
  socket.on("message", message => {
    try {
      const data = JSON.parse(message);

      // Broadcast message
      const chatMessage = JSON.stringify({
        type: "chat",
        username: data.username,
        text: data.text,
      });

      wss.clients.forEach(client => {
        if (client.readyState === WebSocket.OPEN) {
          client.send(chatMessage);
        }
      });
    } catch (error) {
      console.error("Error processing message:", error);
    }
  });

  socket.on("close", () => {
    const chatMessage = JSON.stringify({
      type: "system",
      text: `${username} left`,
    });
    wss.clients.forEach(client => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(chatMessage);
      }
    });
  });
  //Handle errors
  socket.on("error", error => {
    console.error(`${username} disconnected`);
  });
});

server.listen(PORT, () => {
  console.log("Server is listening on http://localhost:3001");
});
