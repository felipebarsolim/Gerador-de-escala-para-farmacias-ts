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
    required_roles: string;
    urgency: TaskUrgency;
    expected_duration: string;
    category: TaskCategory;
    is_finished: boolean;
    pharmacy_id: number;
}

export class KnexTaskRepository implements TaskRepository {
    private readonly tableName = "tasks";

    private parseRequiredRoles(value: string): string[] {
        const roles: unknown = JSON.parse(value);
        if (
            !Array.isArray(roles) ||
            !roles.every((role) => typeof role === "string")
        ) {
            throw new Error("Stored task required roles are invalid");
        }
        return roles;
    }

    private toDomain(row: TaskRow): Task {
        return new Task(
            row.id,
            row.name,
            row.expected_duration,
            this.parseRequiredRoles(row.required_roles),
            row.category,
            row.urgency,
            row.is_finished ? true : false,
        );
    }

    async findAll(pharmacyId: number): Promise<Task[]> {
        const rows = await connection<TaskRow>(this.tableName)
            .where({ pharmacy_id: pharmacyId })
            .select("*");
        return rows.map((row) => this.toDomain(row));
    }

    async create(pharmacyId: number, data: CreateTaskDTO): Promise<Task> {
        const [newTask] = await connection(this.tableName)
            .insert({
                name: data.name,
                category: data.category,
                required_roles: JSON.stringify(data.requiredRole),
                urgency: data.urgency,
                expected_duration: data.expectedDuration,
                pharmacy_id: pharmacyId,
            })
            .returning("*");

        return this.toDomain(newTask);
    }

    async delete(pharmacyId: number, id: number): Promise<number> {
        return await connection(this.tableName)
            .where({ id, pharmacy_id: pharmacyId })
            .del();
    }

    async findById(pharmacyId: number, id: number): Promise<Task | null> {
        const row = await connection<TaskRow>(this.tableName)
            .where({ id, pharmacy_id: pharmacyId })
            .first();

        return row ? this.toDomain(row) : null;
    }

    async update(
        pharmacyId: number,
        id: number,
        data: UpdateTaskDTO,
    ): Promise<Task | null> {
        const columns: Record<string, unknown> = {};
        if (data.name !== undefined) columns.name = data.name;
        if (data.category !== undefined) columns.category = data.category;
        if (data.urgency !== undefined) columns.urgency = data.urgency;
        if (data.requiredRole !== undefined)
            columns.required_roles = JSON.stringify(data.requiredRole);
        if (data.expectedDuration !== undefined)
            columns.expected_duration = data.expectedDuration;
        if (data.isFinished !== undefined)
            columns.is_finished = data.isFinished;

        const affected = await connection(this.tableName)
            .where({ id, pharmacy_id: pharmacyId })
            .update(columns);
        if (affected <= 0) return null;
        return this.findById(pharmacyId, id);
    }
}
