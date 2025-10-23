const path = require("path");
const fs = require("fs-extra");
const os = require("os");

// Helper to get notes directory for current user
const getNotesDir = () => {
  const homeDir = os.homedir(); // /home/{username}
  return path.join(homeDir, "notes");
};

// Helper to get today's file name
const getFilePath = (dateStr) => {
  const notesDir = getNotesDir();
  const fileName = `${dateStr}-todo.md`;
  return path.join(notesDir, fileName);
};

// Ensure notes directory exists
fs.ensureDirSync(getNotesDir());

const readTodos = async (filePath) => {
  if (!(await fs.pathExists(filePath))) {
    return []; // no file, empty todos
  }
  const content = await fs.readFile(filePath, "utf-8");
  const todos = [];
  const lines = content.split("\n");
  for (let line of lines) {
    const match = line.match(/- \[( |x)\] (.+)/);
    if (match) {
      todos.push({ done: match[1] === "x", task: match[2] });
    }
  }
  return todos;
};

const writeTodos = async (filePath, todos) => {
  const lines = todos.map((t) => `- [${t.done ? "x" : " "}] ${t.task}`);
  const content = "# Todos\n\n" + lines.join("\n");
  await fs.writeFile(filePath, content, "utf-8");
};

// Controller methods
exports.getTodos = async (req, res) => {
  const date = req.query.date || new Date().toISOString().slice(0, 10); // YYYY-MM-DD
  const filePath = getFilePath(date);
  const todos = await readTodos(filePath);
  res.json(todos);
};

exports.addTodo = async (req, res) => {
  const { task, date } = req.body;
  if (!task) return res.status(400).json({ error: "Task is required" });

  const dateStr = date || new Date().toISOString().slice(0, 10);
  const filePath = getFilePath(dateStr);
  const todos = await readTodos(filePath);
  todos.push({ done: false, task });
  await writeTodos(filePath, todos);
  res.json(todos);
};

exports.updateTodo = async (req, res) => {
  const { index, done, date } = req.body;
  if (index === undefined)
    return res.status(400).json({ error: "Index is required" });

  const dateStr = date || new Date().toISOString().slice(0, 10);
  const filePath = getFilePath(dateStr);
  const todos = await readTodos(filePath);

  if (index < 0 || index >= todos.length)
    return res.status(400).json({ error: "Invalid index" });

  if (done !== undefined) todos[index].done = done;
  if (req.body.task) todos[index].task = req.body.task;

  await writeTodos(filePath, todos);
  res.json(todos);
};

exports.deleteTodo = async (req, res) => {
  const { index, date } = req.body;
  if (index === undefined)
    return res.status(400).json({ error: "Index is required" });

  const dateStr = date || new Date().toISOString().slice(0, 10);
  const filePath = getFilePath(dateStr);
  const todos = await readTodos(filePath);

  if (index < 0 || index >= todos.length)
    return res.status(400).json({ error: "Invalid index" });

  todos.splice(index, 1);
  await writeTodos(filePath, todos);
  res.json(todos);
};
