import { Router } from "express";
import { KnexWeeklyScheduleRepository } from "../databases/better-sqlite/repositories/WeeklySchedule.repository.js";
import { WeeklyScheduleService } from "../services/WeeklySchedule.service.js";
import { WeeklyScheduleController } from "../controllers/WeeklySchedule.controller.js";
import { requireAuth } from "../middlewares/requireAuth.js";
import { requirePermission } from "../middlewares/requirePermission.js";

const weeklyScheduleRouter = Router();

const weeklyScheduleRepository = new KnexWeeklyScheduleRepository();
const weeklyScheduleService = new WeeklyScheduleService(
    weeklyScheduleRepository,
);
const weeklyScheduleController = new WeeklyScheduleController(
    weeklyScheduleService,
);

weeklyScheduleRouter.get("/weekly-schedule", requireAuth, (req, res, next) =>
    weeklyScheduleController.getAllData(req, res, next),
);
weeklyScheduleRouter.post(
    "/weekly-schedule",
    requireAuth,
    requirePermission("schedule:create"),
    (req, res, next) => weeklyScheduleController.create(req, res, next),
);
weeklyScheduleRouter.get(
    "/weekly-schedule/:id",
    requireAuth,
    (req, res, next) => weeklyScheduleController.findById(req, res, next),
);
weeklyScheduleRouter.delete(
    "/weekly-schedule/:id",
    requireAuth,
    requirePermission("schedule:delete"),
    (req, res, next) => weeklyScheduleController.delete(req, res, next),
);

export default weeklyScheduleRouter;
