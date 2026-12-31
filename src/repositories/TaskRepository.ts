import { Task } from "../entities/Task.js";

export interface CreateTaskDTO {
    name: string;
    category: string;
    urgency: string;
    requiredRole: string[];
    expectedDuration: string;
}

export interface UpdateTaskDTO {
    name?: string;
    category?: string;
    urgency?: string;
    requiredRole?: string[];
    expectedDuration?: string;
    isFinished?: boolean;
    onGoing?: boolean;
}

export interface TaskRepository {
    create(pharmacyId: number, task: CreateTaskDTO): Promise<Task>;
    findAll(pharmacyId: number): Promise<Task[]>;
    findById(pharmacyId: number, id: number): Promise<Task | null>;
    delete(pharmacyId: number, id: number): Promise<number>;
    update(
        pharmacyId: number,
        id: number,
        data: UpdateTaskDTO,
    ): Promise<Task | null>;
}
