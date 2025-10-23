const express = require("express");
const router = express.Router();
const notesController = require("../controllers/notesController");

router.get("/todos", notesController.getTodos);
router.post("/todos", notesController.addTodo);
router.put("/todos", notesController.updateTodo);
router.delete("/todos", notesController.deleteTodo);

module.exports = router;
