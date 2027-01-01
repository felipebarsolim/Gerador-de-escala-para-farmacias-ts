import { Router } from "express";
import { KnexTaskRepository } from "../databases/better-sqlite/repositories/task.repository.js";
import { TaskService } from "../services/Task.service.js";
import { TaskController } from "../controllers/Task.controller.js";
import { requireAuth } from "../middlewares/requireAuth.js";
import { requirePermission } from "../middlewares/requirePermission.js";

const taskRouter = Router();

const taskRepository = new KnexTaskRepository();
const taskService = new TaskService(taskRepository);
const taskController = new TaskController(taskService);

taskRouter.get("/tasks", requireAuth, (req, res, next) =>
    taskController.findAll(req, res, next),
);
taskRouter.get("/tasks/:id", requireAuth, (req, res, next) =>
    taskController.findById(req, res, next),
);
taskRouter.post(
    "/tasks",
    requireAuth,
    requirePermission("task:create"),
    (req, res, next) => taskController.create(req, res, next),
);
taskRouter.delete(
    "/tasks/:id",
    requireAuth,
    requirePermission("task:delete"),
    (req, res, next) => taskController.delete(req, res, next),
);
taskRouter.patch(
    "/tasks/:id",
    requireAuth,
    requirePermission("task:update"),
    (req, res, next) => taskController.update(req, res, next),
);

export default taskRouter;
