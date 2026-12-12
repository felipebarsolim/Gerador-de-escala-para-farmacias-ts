import {
    ServiceSchedule,
    type IServices,
} from "../../../entities/ServiceSchedule.js";
import { ServiceScheduleRepository } from "../../../repositories/ServiceScheduleRepository.js";
import connection from "../connection.js";
import { ApiError } from "../../../utils/APIerror.js";

interface ServiceScheduleRow {
    id: number;
    day: number;
    service: string | IServices[];
}

function isService(value: unknown): value is IServices {
    return (
        typeof value === "object" &&
        value !== null &&
        "id" in value &&
        typeof value.id === "number" &&
        "employeeId" in value &&
        typeof value.employeeId === "string" &&
        "hour" in value &&
        typeof value.hour === "number" &&
        "task" in value &&
        typeof value.task === "object" &&
        value.task !== null
    );
}

export class KnexServiceScheduleRepository implements ServiceScheduleRepository {
    private readonly tableName = "service_schedule";

    private parseServices(value: string | IServices[]): IServices[] {
        const services: unknown =
            typeof value === "string" ? JSON.parse(value) : value;
        if (!Array.isArray(services) || !services.every(isService)) {
            throw new TypeError("Invalid service schedule data in database");
        }

        return services;
    }

    private toDomain(row: ServiceScheduleRow): ServiceSchedule {
        return new ServiceSchedule(
            row.id,
            row.day,
            this.parseServices(row.service),
        );
    }

    async save(
        serviceSchedule: ServiceSchedule[],
        incialDay: number,
        finalDay: number,
    ): Promise<ServiceSchedule[]> {
        if (!Array.isArray(serviceSchedule) || serviceSchedule.length === 0) {
            throw new ApiError(
                "Service schedule must be a non-empty array",
                "ValidationError",
                400,
            );
        }

        return connection.transaction(async (trx) => {
            await trx(this.tableName)
                .whereBetween("day", [incialDay, finalDay])
                .del();
            const rows = await connection<ServiceScheduleRow>(this.tableName)
                .insert(
                    serviceSchedule.map((schedule) => ({
                        day: schedule.day,
                        service: JSON.stringify(schedule.service),
                    })),
                )
                .returning("*");

            return rows.map((row) => this.toDomain(row));
        });
    }

    async getAllData(): Promise<ServiceSchedule[]> {
        const rows = await connection<ServiceScheduleRow>(
            this.tableName,
        ).select("*");
        return rows.map((row) => this.toDomain(row));
    }

    async getById(id: number): Promise<ServiceSchedule> {
        const row = await connection<ServiceScheduleRow>(this.tableName)
            .where({ id })
            .first();
        if (!row) {
            throw new ApiError("Service schedule not found", "NotFound", 404);
        }

        return this.toDomain(row);
    }

    async getByDate(day: number): Promise<ServiceSchedule> {
        const row = await connection<ServiceScheduleRow>(this.tableName)
            .where({ day })
            .first();
        if (!row) {
            throw new ApiError("Service schedule not found", "NotFound", 404);
        }

        return this.toDomain(row);
    }

    async delete(id: number): Promise<number> {
        return connection(this.tableName).where({ id }).del();
    }

    async deleteByDay(day: number): Promise<number> {
        return await connection(this.tableName).where("day", day).del();
    }
}
