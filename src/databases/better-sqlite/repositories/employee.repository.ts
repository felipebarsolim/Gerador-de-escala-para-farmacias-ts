import type {
    CreateEmployeeDTO,
    EmployeeRepository,
    UpdateEmployeeDTO,
} from "../../../repositories/EmployeeRepository.js";
import { Employee, type IDailySchedule } from "../../../entities/Employee.js";
import connection from "../connection.js";
import { ApiError } from "../../../utils/APIerror.js";

interface EmployeeRow {
    id: string;
    name: string;
    role: string;
    weekly_schedule: string;
    is_working: boolean | number;
    pharmacy_id: number;
}

function isDailySchedule(value: unknown): value is IDailySchedule {
    return (
        typeof value === "object" &&
        value !== null &&
        "day" in value &&
        typeof value.day === "number" &&
        "entry" in value &&
        typeof value.entry === "number" &&
        "exit" in value &&
        typeof value.exit === "number"
    );
}

function parseWeeklySchedule(serialized: string): IDailySchedule[] {
    const value: unknown = JSON.parse(serialized);
    if (!Array.isArray(value) || !value.every(isDailySchedule)) {
        throw new TypeError("Invalid employee weekly schedule in database");
    }

    return value;
}

export class KnexEmployeeRepository implements EmployeeRepository {
    private readonly tableName = "employees";

    private toDomain(row: EmployeeRow): Employee {
        return new Employee(
            row.id,
            row.name,
            row.role,
            parseWeeklySchedule(row.weekly_schedule),
            row.is_working === true || row.is_working === 1,
        );
    }

    async findById(pharmacyId: number, id: string): Promise<Employee | null> {
        const row = await connection<EmployeeRow>(this.tableName)
            .where({ id, pharmacy_id: pharmacyId })
            .first();

        return row ? this.toDomain(row) : null;
    }

    async findAll(pharmacyId: number): Promise<Employee[]> {
        const rows = await connection<EmployeeRow>(this.tableName)
            .where({ pharmacy_id: pharmacyId })
            .select();
        return rows.map((row) => this.toDomain(row));
    }

    async create(
        pharmacyId: number,
        data: CreateEmployeeDTO,
    ): Promise<Employee> {
        return await connection.transaction(async (trx) => {
            const existingId = await trx(this.tableName)
                .where({ id: data.id })
                .first();

            if (existingId)
                throw new ApiError("This Id already exists", "conflict", 409);

            const [employee] = await trx<EmployeeRow>(this.tableName)
                .insert({
                    id: data.id,
                    name: data.name,
                    role: data.role,
                    weekly_schedule: JSON.stringify([]),
                    is_working: false,
                    pharmacy_id: pharmacyId,
                })
                .returning("*");

            if (!employee)
                throw new ApiError(
                    "Error in create employee",
                    "SQLiteError",
                    500,
                );
            return this.toDomain(employee);
        });
    }

    async delete(pharmacyId: number, id: string): Promise<number> {
        return await connection(this.tableName)
            .where({ id, pharmacy_id: pharmacyId })
            .delete();
    }

    async update(
        pharmacyId: number,
        id: string,
        data: UpdateEmployeeDTO,
    ): Promise<Employee | null> {
        const columns: Record<string, unknown> = {};
        if (data.name !== undefined) columns.name = data.name;
        if (data.role !== undefined) columns.role = data.role;
        const affected = await connection<EmployeeRow>(this.tableName)
            .where({ id, pharmacy_id: pharmacyId })
            .update(columns);
        if (affected <= 0) return null;
        return this.findById(pharmacyId, id);
    }
}
