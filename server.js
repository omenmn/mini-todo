const express = require("express");
const cors = require("cors");
const { port } = require("./config");
const indexRoutes = require("./routes/index");
const notesRoutes = require("./routes/notes");
const logger = require("./middleware/logger");
const http = require("http");
const { Server } = require("socket.io");
const path = require("path");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(cors());
app.use(express.json());
app.use(logger);

// Serve frontend
app.use(express.static(path.join(__dirname, "public")));

app.use("/", indexRoutes);
app.use("/notes", notesRoutes);

// Notify frontend on file change
const fs = require("fs-extra");
const os = require("os");

const getNotesDir = () => path.join(os.homedir(), "notes");

const watchFile = (filePath) => {
  if (!fs.existsSync(filePath)) return;
  fs.watch(filePath, async () => {
    // Emit event to frontend
    io.emit("file-updated", {
      date: path.basename(filePath, "-todo.md").slice(0, 10),
    });
  });
};

// Watch all existing .md files in notes folder
const notesDir = getNotesDir();
fs.ensureDirSync(notesDir);
fs.readdir(notesDir, (err, files) => {
  if (!err) {
    files
      .filter((f) => f.endsWith("-todo.md"))
      .forEach((f) => watchFile(path.join(notesDir, f)));
  }
});

// Watch notes folder for new files
fs.watch(notesDir, (eventType, filename) => {
  if (filename && filename.endsWith("-todo.md")) {
    watchFile(path.join(notesDir, filename));
  }
});

io.on("connection", (socket) => {
  console.log("Client connected via WebSocket");
});

server.listen(port, () => {
  console.log(`Server running on http://localhost:${port}`);
});
