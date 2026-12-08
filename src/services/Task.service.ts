import { NextFunction } from "express";
import { Task } from "../entities/Task.js";
import {
    CreateTaskDTO,
    TaskRepository,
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

    async delete(id: number): Promise<void> {
        const affectedLines = await this.taskRepository.delete(id);
        if (affectedLines <= 0)
            throw new ApiError("Task not found", "NotFound", 404);
        return;
    }
}
