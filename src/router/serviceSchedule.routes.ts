import { Router } from "express";
import { KnexServiceScheduleRepository } from "../databases/better-sqlite/repositories/ServiceSchedule.repository.js";
import { ServiceScheduleService } from "../services/ServiceSchedule.service.js";
import { KnexEmployeeRepository } from "../databases/better-sqlite/repositories/employee.repository.js";
import { KnexCustomertrafficRepository } from "../databases/better-sqlite/repositories/customerTraffic.repository.js";
import { KnexTaskRepository } from "../databases/better-sqlite/repositories/task.repository.js";
import { ServiceScheduleController } from "../controllers/ServiceSchedule.controller.js";
import { requireAuth } from "../middlewares/requireAuth.js";
import { requirePermission } from "../middlewares/requirePermission.js";

const serviceScheduleRouter = Router();

const employeeRepository = new KnexEmployeeRepository();
const customerTrafficRepository = new KnexCustomertrafficRepository();
const taskRepository = new KnexTaskRepository();
const serviceScheduleRepository = new KnexServiceScheduleRepository();

const serviceScheduleService = new ServiceScheduleService(
    employeeRepository,
    customerTrafficRepository,
    taskRepository,
    serviceScheduleRepository,
);
const serviceScheduleController = new ServiceScheduleController(
    serviceScheduleService,
);

serviceScheduleRouter.get("/service-schedule", requireAuth, (req, res, next) =>
    serviceScheduleController.getAllData(req, res, next),
);
serviceScheduleRouter.get(
    "/service-schedule/day/:day",
    requireAuth,
    (req, res, next) => serviceScheduleController.getByDate(req, res, next),
);
serviceScheduleRouter.get(
    "/service-schedule/:id",
    requireAuth,
    (req, res, next) => serviceScheduleController.getById(req, res, next),
);
serviceScheduleRouter.post(
    "/service-schedule",
    requireAuth,
    requirePermission("schedule:create"),
    (req, res, next) => serviceScheduleController.create(req, res, next),
);
serviceScheduleRouter.delete(
    "/service-schedule/:id",
    requireAuth,
    requirePermission("schedule:delete"),
    (req, res, next) => serviceScheduleController.delete(req, res, next),
);
serviceScheduleRouter.delete(
    "/service-schedule/day/:day",
    requireAuth,
    requirePermission("schedule:delete"),
    (req, res, next) => serviceScheduleController.deleteByDay(req, res, next),
);

export default serviceScheduleRouter;
