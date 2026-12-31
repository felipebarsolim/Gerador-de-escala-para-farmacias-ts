import { Task } from "../entities/Task.js";
import {
    CreateTaskDTO,
    TaskRepository,
    UpdateTaskDTO,
} from "../repositories/TaskRepository.js";
import { ApiError } from "../utils/APIerror.js";

export class TaskService {
    constructor(private readonly taskRepository: TaskRepository) {}

    async create(pharmacyId: number, task: CreateTaskDTO): Promise<Task> {
        const allowedFields = [
            "name",
            "category",
            "urgency",
            "requiredRole",
            "expectedDuration",
        ];

        if (!task || typeof task !== "object") {
            throw new ApiError(
                "Request body must be an object",
                "ValidationError",
                400,
            );
        }
        const receivedFields = Object.keys(task);

        for (const field of receivedFields) {
            if (!allowedFields.includes(field)) {
                throw new ApiError(
                    `Invalid field ${field}`,
                    "ValidationError",
                    400,
                );
            }
        }
        for (const field of [
            "name",
            "category",
            "urgency",
            "expectedDuration",
        ] as const) {
            if (task[field] !== undefined && typeof task[field] !== "string") {
                throw new ApiError(
                    `${field} must be a string`,
                    "ValidationError",
                    400,
                );
            }
            if (task[field] === undefined || task[field].trim() === "") {
                throw new ApiError(
                    `${field} must be non-empty`,
                    "ValidationError",
                    400,
                );
            }
            if (
                field === "expectedDuration" &&
                task[field] !== undefined &&
                (!Number.isInteger(Number(task[field])) ||
                    Number(task[field]) <= 0)
            ) {
                throw new ApiError(
                    `${field} must be a positive integer`,
                    "ValidationError",
                    400,
                );
            }

            if (
                field === "urgency" &&
                task[field] !== undefined &&
                (!Number.isInteger(Number(task[field])) ||
                    Number(task[field]) < 1 ||
                    Number(task[field]) > 5)
            ) {
                throw new ApiError(
                    `${field} must be between 1 and 5`,
                    "ValidationError",
                    400,
                );
            }

            if (
                field === "category" &&
                task[field] !== undefined &&
                !["execução", "financeiro", "treinamento", "técnica"].includes(
                    task[field],
                )
            ) {
                throw new ApiError(
                    `${field} must be one of: execução, financeiro, treinamento, técnica`,
                    "ValidationError",
                    400,
                );
            }
        }

        if (
            !Array.isArray(task.requiredRole) ||
            task.requiredRole.length === 0
        ) {
            throw new ApiError(
                "requiredRole must be a non-empty array",
                "ValidationError",
                400,
            );
        }
        for (const role of task.requiredRole) {
            if (typeof role !== "string" || role.trim() === "") {
                throw new ApiError(
                    "requiredRole items must be non-empty strings",
                    "ValidationError",
                    400,
                );
            }
        }

        return await this.taskRepository.create(pharmacyId, task);
    }

    async findAll(pharmacyId: number): Promise<Task[]> {
        return await this.taskRepository.findAll(pharmacyId);
    }

    async findById(pharmacyId: number, id: number): Promise<Task> {
        const task = await this.taskRepository.findById(pharmacyId, id);
        if (!task) throw new ApiError("Task not found", "NotFound", 404);
        return task;
    }

    async delete(pharmacyId: number, id: number): Promise<void> {
        const affectedLines = await this.taskRepository.delete(pharmacyId, id);
        if (affectedLines <= 0)
            throw new ApiError("Task not found", "NotFound", 404);
        return;
    }

    async update(
        pharmacyId: number,
        id: number,
        data: UpdateTaskDTO,
    ): Promise<Task | null> {
        const allowedFields = [
            "name",
            "category",
            "urgency",
            "requiredRole",
            "expectedDuration",
            "isFinished",
        ];

        if (!data || typeof data !== "object") {
            throw new ApiError(
                "Request Body must be an object",
                "ValidationError",
                400,
            );
        }

        const receivedFields = Object.keys(data);

        if (receivedFields.length === 0) {
            throw new ApiError("No fields to update", "ValidationError", 400);
        }

        for (const field of receivedFields) {
            if (!allowedFields.includes(field)) {
                throw new ApiError(
                    `Invalid field ${field}`,
                    "ValidationError",
                    400,
                );
            }
        }

        for (const field of [
            "name",
            "category",
            "urgency",
            "expectedDuration",
        ] as const) {
            if (data[field] !== undefined && typeof data[field] !== "string") {
                throw new ApiError(
                    `${field} must be a string`,
                    "ValidationError",
                    400,
                );
            }
        }

        if (data.name !== undefined && data.name.trim() === "") {
            throw new ApiError("Task name is required", "ValidationError", 400);
        }

        if (
            data.requiredRole !== undefined &&
            (!Array.isArray(data.requiredRole) ||
                data.requiredRole.length === 0)
        ) {
            throw new ApiError(
                "requiredRole must be a non-empty array",
                "ValidationError",
                400,
            );
        }

        if (
            data.requiredRole !== undefined &&
            data.requiredRole.some(
                (role) => typeof role !== "string" || role.trim() === "",
            )
        ) {
            throw new ApiError(
                "requiredRole items must be non-empty strings",
                "ValidationError",
                400,
            );
        }

        if (data.expectedDuration !== undefined) {
            const duration = Number(data.expectedDuration);
            if (!Number.isFinite(duration) || duration <= 0) {
                throw new ApiError(
                    "Expected Duration must be a positive integer",
                    "ValidationError",
                    400,
                );
            }
        }

        if (
            data.isFinished !== undefined &&
            typeof data.isFinished !== "boolean"
        ) {
            throw new ApiError("isFinished must be a boolean");
        }

        const updated = await this.taskRepository.update(pharmacyId, id, data);
        if (!updated) throw new ApiError("Task not found", "NotFound", 404);
        return updated;
    }
}
