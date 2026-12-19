import { Task } from "../entities/Task.js";
import {
    CreateTaskDTO,
    TaskRepository,
    UpdateTaskDTO,
} from "../repositories/TaskRepository.js";
import { ApiError } from "../utils/APIerror.js";

export class TaskService {
    constructor(private readonly taskRepository: TaskRepository) {}

    async create(task: CreateTaskDTO): Promise<Task> {
        if (task.name.trim() === "")
            throw new ApiError("Task name is required", "ValidationError", 400);
        if (task.requiredRole.trim() === "")
            throw new ApiError(
                "Task required role is a required field",
                "ValidationError",
                400,
            );
        const expectedDuration = Number(task.expectedDuration);
        if (!Number.isFinite(expectedDuration) || expectedDuration <= 0)
            throw new ApiError(
                "Expected Duration must be a positive number",
                "ValidationError",
                400,
            );

        return await this.taskRepository.create(task);
    }

    async findAll(): Promise<Task[]> {
        const tasks = await this.taskRepository.findAll();
        if (tasks.length === 0)
            throw new ApiError("No data founded", "NotFound", 404);
        return tasks;
    }

    async findById(id: number): Promise<Task> {
        const task = await this.taskRepository.findById(id);
        if (!task) throw new ApiError("Task not found", "NotFound", 404);
        return task;
    }

    async delete(id: number): Promise<void> {
        const affectedLines = await this.taskRepository.delete(id);
        if (affectedLines <= 0)
            throw new ApiError("Task not found", "NotFound", 404);
        return;
    }

    async update(id: number, data: UpdateTaskDTO): Promise<Task | null> {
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
            "requiredRole",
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
            data.requiredRole.trim() === ""
        ) {
            throw new ApiError(
                "Task Required Role is a required field",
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

        const updated = await this.taskRepository.update(id, data);
        if (!updated) throw new ApiError("Task not found", "NotFound", 404);
        return updated;
    }
}
