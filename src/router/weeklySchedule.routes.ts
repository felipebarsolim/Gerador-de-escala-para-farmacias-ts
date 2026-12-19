import { Router } from "express";
import { KnexWeeklyScheduleRepository } from "../databases/better-sqlite/repositories/WeeklySchedule.repository.js";
import { WeeklyScheduleService } from "../services/WeeklySchedule.service.js";
import { WeeklyScheduleController } from "../controllers/WeeklySchedule.controller.js";

const weeklyScheduleRouter = Router();

const weeklyScheduleRepository = new KnexWeeklyScheduleRepository();
const weeklyScheduleService = new WeeklyScheduleService(
    weeklyScheduleRepository,
);
const weeklyScheduleController = new WeeklyScheduleController(
    weeklyScheduleService,
);

weeklyScheduleRouter.get("/weekly-schedule", (req, res, next) =>
    weeklyScheduleController.getAllData(req, res, next),
);
weeklyScheduleRouter.post("/weekly-schedule", (req, res, next) =>
    weeklyScheduleController.create(req, res, next),
);
weeklyScheduleRouter.get("/weekly-schedule/:id", (req, res, next) =>
    weeklyScheduleController.findById(req, res, next),
);
weeklyScheduleRouter.delete("/weekly-schedule/:id", (req, res, next) =>
    weeklyScheduleController.delete(req, res, next),
);

export default weeklyScheduleRouter;
