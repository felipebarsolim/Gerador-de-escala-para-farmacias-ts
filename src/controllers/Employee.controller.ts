import { NextFunction, Request, Response } from "express";
import { EmployeeService } from "../services/employee.service.js";
import { ApiError } from "../utils/APIerror.js";
import { getPharmacyId } from "../middlewares/requireAuth.js";

export class EmployeeController {
    constructor(private readonly employeeService: EmployeeService) {}

    async create(
        req: Request,
        res: Response,
        next: NextFunction,
    ): Promise<void> {
        try {
            const { name, role, id } = req.body;
            const employee = await this.employeeService.create(
                getPharmacyId(req),
                {
                    name,
                    role,
                    id,
                },
            );
            res.status(201).json(employee);
        } catch (err) {
            next(err);
        }
    }

    async findAll(
        req: Request,
        res: Response,
        next: NextFunction,
    ): Promise<void> {
        try {
            const employees = await this.employeeService.findAll(
                getPharmacyId(req),
            );
            res.status(200).json(employees);
        } catch (err) {
            next(err);
        }
    }

    async findById(
        req: Request,
        res: Response,
        next: NextFunction,
    ): Promise<void> {
        try {
            const id = Array.isArray(req.params.id)
                ? req.params.id[0]
                : req.params.id;
            if (!id) {
                throw new ApiError(
                    "Employee Id is required",
                    "ValidationError",
                    400,
                );
            }
            const employee = await this.employeeService.findById(
                getPharmacyId(req),
                id,
            );
            res.status(200).json(employee);
        } catch (err) {
            next(err);
        }
    }

    async delete(
        req: Request,
        res: Response,
        next: NextFunction,
    ): Promise<void> {
        try {
            const id = Array.isArray(req.params.id)
                ? req.params.id[0]
                : req.params.id;
            if (!id)
                throw new ApiError(
                    "Employee id is required",
                    "ValidationError",
                    400,
                );
            await this.employeeService.delete(getPharmacyId(req), id);
            res.status(200).json();
        } catch (err) {
            next(err);
        }
    }

    async update(req: Request, res: Response, next: NextFunction) {
        try {
            const id = Array.isArray(req.params.id)
                ? req.params.id[0]
                : req.params.id;
            const payload = req.body;
            const numberId = Number(id);
            if (!id)
                throw new ApiError(
                    "Employee's ID is required",
                    "ValidationError",
                    400,
                );

            if (!Number.isSafeInteger(numberId) || numberId <= 0) {
                throw new ApiError(
                    "Employee's ID must be a positive integer",
                    "ValidationError",
                    400,
                );
            }

            const updated = await this.employeeService.update(
                getPharmacyId(req),
                id,
                payload,
            );
            res.status(200).json(updated);
        } catch (err) {
            next(err);
        }
    }
}
