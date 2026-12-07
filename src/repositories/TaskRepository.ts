import { Task } from "../entities/Task.js";

export interface CreateTaskDTO {
    name: string;
    category: string;
    urgency: string;
    requiredRole: string;
    expectedDuration: string;
}

export interface TaskRepository {
    create(task: CreateTaskDTO): Promise<Task>;
    findAll(): Promise<Task[]>;
    delete(id: number): Promise<number>;
    //update()
}
