import type {
    CreateTaskDTO,
    TaskRepository,
} from "../../../repositories/TaskRepository.js";
import { Task, TaskCategory, TaskUrgency } from "../../../entities/Task.js";
import connection from "../connection.js";

interface TaskRow {
    id: number;
    name: string;
    required_role: string;
    urgency: TaskUrgency;
    expected_duration: string;
    category: TaskCategory;
}

export class KnexTaskRepository implements TaskRepository {
    private readonly tableName = "tasks";
    private toDomain(row: TaskRow): Task {
        return new Task(
            row.id,
            row.name,
            row.expected_duration,
            row.required_role,
            row.category,
            row.urgency,
        );
    }

    async findAll(): Promise<Task[]> {
        const rows = await connection<TaskRow>(this.tableName).select("*");
        return rows.map((row) => this.toDomain(row));
    }

    async create(data: CreateTaskDTO): Promise<Task> {
        const [newTask] = await connection(this.tableName)
            .insert({
                name: data.name,
                category: data.category,
                required_role: data.requiredRole,
                urgency: data.urgency,
                expected_duration: data.expectedDuration,
            })
            .returning("*");

        return this.toDomain(newTask);
    }

    async delete(id: number): Promise<number> {
        return await connection(this.tableName).where({ id }).del();
    }
}
