import { TaskService } from "../services/Task.service.js";
import { Request, Response, NextFunction } from "express";
import { ApiError } from "../utils/APIerror.js";
import { getPharmacyId } from "../middlewares/requireAuth.js";

export class TaskController {
    constructor(private readonly taskService: TaskService) {}

    async create(
        req: Request,
        res: Response,
        next: NextFunction,
    ): Promise<void> {
        try {
            const { name, urgency, requiredRole, category, expectedDuration } =
                req.body;
            const newTask = await this.taskService.create(getPharmacyId(req), {
                name,
                urgency,
                requiredRole,
                category,
                expectedDuration,
            });
            res.status(201).json(newTask);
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
            const tasks = await this.taskService.findAll(getPharmacyId(req));
            res.status(200).json(tasks);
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
            const id = Number(req.params.id);
            if (!Number.isSafeInteger(id))
                throw new ApiError(
                    `Invalid param '${req.params.id}' in URL`,
                    "ValidationError",
                    400,
                );
            await this.taskService.delete(getPharmacyId(req), id);
            res.status(200).json();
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
            const id = Number(req.params.id);
            if (!Number.isSafeInteger(id)) {
                throw new ApiError(
                    `Invalid Params ${req.params.id}`,
                    "ValidationError",
                    400,
                );
            }
            const task = await this.taskService.findById(
                getPharmacyId(req),
                id,
            );
            res.status(200).json(task);
        } catch (err) {
            next(err);
        }
    }

    async update(
        req: Request,
        res: Response,
        next: NextFunction,
    ): Promise<void> {
        try {
            const payload = req.body;
            const id = Number(req.params.id);
            if (!Number.isSafeInteger(id)) {
                throw new ApiError(
                    `Invalid Params ${req.params.id}`,
                    "ValidationError",
                    400,
                );
            }
            const task = await this.taskService.update(
                getPharmacyId(req),
                id,
                payload,
            );
            res.status(200).json(task);
        } catch (err) {
            next(err);
        }
    }
}
