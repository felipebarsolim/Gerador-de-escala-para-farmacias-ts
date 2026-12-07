import { Router } from "express";
import { employeeRepository } from "../databases/better-sqlite/employees/employee.repository.js";
import { EmployeeService } from "../services/employee.service.js";
import { EmployeeController } from "../controllers/Employee.controller.js";

const employeeRoutes = Router();

const employeeService = new EmployeeService(employeeRepository);
const employeeController = new EmployeeController(employeeService);

employeeRoutes.post("/employees", (req, res, next) =>
    employeeController.create(req, res, next),
);
employeeRoutes.get("/employees", (req, res, next) =>
    employeeController.findAll(req, res, next),
);
employeeRoutes.get("/employees/:id", (req, res, next) =>
    employeeController.findById(req, res, next),
);
employeeRoutes.delete("/employees/:id", (req, res, next) =>
    employeeController.delete(req, res, next),
);

export default employeeRoutes;
