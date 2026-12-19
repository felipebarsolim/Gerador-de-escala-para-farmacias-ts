import type {
    CreateTaskDTO,
    TaskRepository,
    UpdateTaskDTO,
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
    is_finished: boolean;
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
            row.is_finished ? true : false,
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

    async findById(id: number): Promise<Task | null> {
        const row = await connection<TaskRow>(this.tableName)
            .where({ id })
            .first();

        return row ? this.toDomain(row) : null;
    }

    async update(id: number, data: UpdateTaskDTO): Promise<Task | null> {
        const columns: Record<string, unknown> = {};
        if (data.name !== undefined) columns.name = data.name;
        if (data.category !== undefined) columns.category = data.category;
        if (data.urgency !== undefined) columns.urgency = data.urgency;
        if (data.requiredRole !== undefined)
            columns.required_role = data.requiredRole;
        if (data.expectedDuration !== undefined)
            columns.expected_duration = data.expectedDuration;
        if (data.isFinished !== undefined)
            columns.is_finished = data.isFinished;

        const affected = await connection(this.tableName)
            .where({ id })
            .update(columns);
        if (affected <= 0) return null;
        return this.findById(id);
    }
}
