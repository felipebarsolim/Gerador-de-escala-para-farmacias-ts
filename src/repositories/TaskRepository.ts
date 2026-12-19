import { Task } from "../entities/Task.js";

export interface CreateTaskDTO {
    name: string;
    category: string;
    urgency: string;
    requiredRole: string;
    expectedDuration: string;
}

export interface UpdateTaskDTO {
    name?: string;
    category?: string;
    urgency?: string;
    requiredRole?: string;
    expectedDuration?: string;
    isFinished?: boolean;
    onGoing?: boolean;
}

export interface TaskRepository {
    create(task: CreateTaskDTO): Promise<Task>;
    findAll(): Promise<Task[]>;
    findById(id: number): Promise<Task | null>;
    delete(id: number): Promise<number>;
    update(id: number, data: UpdateTaskDTO): Promise<Task | null>;
}
