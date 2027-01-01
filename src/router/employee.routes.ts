import { Router } from "express";
import { KnexEmployeeRepository } from "../databases/better-sqlite/repositories/employee.repository.js";
import { EmployeeService } from "../services/employee.service.js";
import { EmployeeController } from "../controllers/Employee.controller.js";
import { requireAuth } from "../middlewares/requireAuth.js";
import { requirePermission } from "../middlewares/requirePermission.js";

const employeeRoutes = Router();

const employeeRepository = new KnexEmployeeRepository();
const employeeService = new EmployeeService(employeeRepository);
const employeeController = new EmployeeController(employeeService);

employeeRoutes.post(
    "/employees",
    requireAuth,
    requirePermission("employee:create"),
    (req, res, next) => employeeController.create(req, res, next),
);
employeeRoutes.get("/employees", requireAuth, (req, res, next) =>
    employeeController.findAll(req, res, next),
);
employeeRoutes.get("/employees/:id", requireAuth, (req, res, next) =>
    employeeController.findById(req, res, next),
);
employeeRoutes.delete(
    "/employees/:id",
    requireAuth,
    requirePermission("employee:delete"),
    (req, res, next) => employeeController.delete(req, res, next),
);
employeeRoutes.patch(
    "/employees/:id",
    requireAuth,
    requirePermission("employee:update"),
    (req, res, next) => employeeController.update(req, res, next),
);

export default employeeRoutes;
