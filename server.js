const express = require("express");
const app = express();
const http = require("http");
const server = http.createServer(app);
const { Server } = require("socket.io");

const io = new Server(server);

// serve frontend
app.use(express.static("public"));

io.on("connection", (socket) => {
  console.log("User connected");

  socket.on("draw", (data) => {
    socket.broadcast.emit("draw", data);
  });
  socket.on("cursor", (data) => {
  socket.broadcast.emit("cursor", data);
});


  socket.on("clear", () => {
    socket.broadcast.emit("clear");
  });
});

server.listen(3000, () => {
  console.log("Server running at http://localhost:3000");
});
