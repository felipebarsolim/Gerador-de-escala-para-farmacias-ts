import { Router } from "express";
import { KnexTaskRepository } from "../databases/better-sqlite/repositories/task.repository.js";
import { TaskService } from "../services/Task.service.js";
import { TaskController } from "../controllers/Task.controller.js";

const taskRouter = Router();

const taskRepository = new KnexTaskRepository();
const taskService = new TaskService(taskRepository);
const taskController = new TaskController(taskService);

taskRouter.get("/tasks", (req, res, next) =>
    taskController.findAll(req, res, next),
);
taskRouter.get("/tasks/:id", (req, res, next) =>
    taskController.findById(req, res, next),
);
taskRouter.post("/tasks", (req, res, next) =>
    taskController.create(req, res, next),
);
taskRouter.delete("/tasks/:id", (req, res, next) =>
    taskController.delete(req, res, next),
);
taskRouter.patch("/tasks/:id", (req, res, next) =>
    taskController.update(req, res, next),
);

export default taskRouter;
