import {
    IDayOfWeek,
    WeeklySchedule,
} from "../../../entities/WeeklySchedule.js";
import type { CreateWeeklyScheduleData } from "../../../entities/WeeklySchedule.js";
import type { IDailySchedule } from "../../../entities/Employee.js";
import { WeeklyScheduleRepository } from "../../../repositories/WeeklySchedule.repository.js";
import connection from "../connection.js";
import { ApiError } from "../../../utils/APIerror.js";
import type { Knex } from "knex";
import {
    getWeeklyScheduleDateRange,
    weeklyScheduleDateRangesOverlap,
} from "../../../utils/weeklyScheduleDateRange.js";

interface WeeklyScheduleRow {
    id: number;
    year: number;
    month: number;
    start_day: number;
    days_of_week: string | IDayOfWeek[];
    pharmacy_id: number;
}

function isTimeSlot(value: unknown): value is IDayOfWeek["timeSlot"][number] {
    return (
        typeof value === "object" &&
        value !== null &&
        "id" in value &&
        typeof value.id === "number" &&
        "hour" in value &&
        typeof value.hour === "number" &&
        "employeeId" in value &&
        Array.isArray(value.employeeId) &&
        value.employeeId.every((id) => typeof id === "string")
    );
}

function isDayOfWeek(value: unknown): value is IDayOfWeek {
    return (
        typeof value === "object" &&
        value !== null &&
        "id" in value &&
        typeof value.id === "number" &&
        "dayOfWeek" in value &&
        typeof value.dayOfWeek === "number" &&
        "timeSlot" in value &&
        Array.isArray(value.timeSlot) &&
        value.timeSlot.every(isTimeSlot)
    );
}

function parseDaysOfWeek(value: string | IDayOfWeek[]): IDayOfWeek[] {
    const days: unknown = typeof value === "string" ? JSON.parse(value) : value;
    if (!Array.isArray(days) || !days.every(isDayOfWeek)) {
        throw new TypeError("Invalid weekly schedule in database");
    }

    return days;
}

export class KnexWeeklyScheduleRepository implements WeeklyScheduleRepository {
    private readonly tableName = "weekly_schedule";

    private toDomain(row: WeeklyScheduleRow): WeeklySchedule {
        return new WeeklySchedule(
            row.id,
            row.year,
            row.month,
            row.start_day,
            parseDaysOfWeek(row.days_of_week),
        );
    }

    private async sync(
        pharmacyId: number,
        transaction: Knex.Transaction,
        employeeId: string[],
        weeklyScheduleArray: CreateWeeklyScheduleData[],
    ): Promise<boolean> {
        if (employeeId.length === 0) return false;

        const employeeIds = [...new Set(employeeId)];

        const requestedEmployees = new Set(employeeIds);
        const hoursByEmployee = new Map<string, Map<number, Set<number>>>();

        for (const weeklySchedule of weeklyScheduleArray) {
            for (const day of weeklySchedule.daysOfWeek) {
                for (const timeSlot of day.timeSlot) {
                    for (const id of timeSlot.employeeId) {
                        if (!requestedEmployees.has(id)) continue;

                        let hoursByDay = hoursByEmployee.get(id);
                        if (!hoursByDay) {
                            hoursByDay = new Map();
                            hoursByEmployee.set(id, hoursByDay);
                        }

                        let hours = hoursByDay.get(day.dayOfWeek);
                        if (!hours) {
                            hours = new Set();
                            hoursByDay.set(day.dayOfWeek, hours);
                        }
                        hours.add(timeSlot.hour);
                    }
                }
            }
        }

        const schedulesByEmployee = new Map<string, IDailySchedule[]>();
        for (const id of employeeIds) {
            const schedule: IDailySchedule[] = [];
            const hoursByDay = hoursByEmployee.get(id);

            if (hoursByDay) {
                for (const [day, assignedHours] of hoursByDay) {
                    const hours = [...assignedHours].sort(
                        (first, second) => first - second,
                    );
                    const firstHour = hours[0];
                    if (firstHour === undefined) continue;

                    let entry = firstHour;
                    let exit = entry + 1;
                    for (const hour of hours.slice(1)) {
                        if (hour === exit) {
                            exit += 1;
                            continue;
                        }

                        schedule.push({ day, entry, exit });
                        entry = hour;
                        exit = hour + 1;
                    }
                    schedule.push({ day, entry, exit });
                }
            }

            schedulesByEmployee.set(
                id,
                schedule.sort(
                    (first, second) =>
                        first.day - second.day || first.entry - second.entry,
                ),
            );
        }

        const existingEmployees = await transaction("employees")
            .select("id")
            .where({ pharmacy_id: pharmacyId })
            .whereIn("id", employeeIds);
        if (existingEmployees.length !== employeeIds.length) return false;

        for (const id of employeeIds) {
            await transaction("employees")
                .where({ id, pharmacy_id: pharmacyId })
                .update({
                    weekly_schedule: JSON.stringify(
                        schedulesByEmployee.get(id),
                    ),
                });
        }

        return true;
    }

    async create(
        pharmacyId: number,
        data: CreateWeeklyScheduleData[],
    ): Promise<WeeklySchedule[]> {
        for (let index = 0; index < data.length; index += 1) {
            const item = data[index];
            if (!item) continue;
            const itemRange = getWeeklyScheduleDateRange(
                item.year,
                item.month,
                item.startDay,
            );
            if (
                data
                    .slice(0, index)
                    .some((week) =>
                        weeklyScheduleDateRangesOverlap(
                            itemRange,
                            getWeeklyScheduleDateRange(
                                week.year,
                                week.month,
                                week.startDay,
                            ),
                        ),
                    )
            ) {
                throw new ApiError(
                    "Submitted schedules cannot have overlapping 7-day ranges",
                    "ValidationError",
                    400,
                );
            }
        }

        return connection.transaction(async (transaction) => {
            const existingByWeek = new Map<string, WeeklyScheduleRow[]>();
            const existingRows = await transaction<WeeklyScheduleRow>(
                this.tableName,
            )
                .where({ pharmacy_id: pharmacyId })
                .orderBy("id", "asc")
                .select("*");

            for (const item of data) {
                const key = `${item.year}:${item.month}:${item.startDay}`;
                const itemRange = getWeeklyScheduleDateRange(
                    item.year,
                    item.month,
                    item.startDay,
                );
                const overlappingRows = existingRows.filter((row) =>
                    weeklyScheduleDateRangesOverlap(
                        itemRange,
                        getWeeklyScheduleDateRange(
                            row.year,
                            row.month,
                            row.start_day,
                        ),
                    ),
                );
                existingByWeek.set(key, overlappingRows);
            }

            const oldEmployeeIds = [...existingByWeek.values()].flatMap(
                (rows) =>
                    rows.flatMap((row) =>
                        parseDaysOfWeek(row.days_of_week).flatMap((day) =>
                            day.timeSlot.flatMap((slot) => slot.employeeId),
                        ),
                    ),
            );
            const newEmployeeIds = data.flatMap((item) =>
                item.daysOfWeek.flatMap((day) =>
                    day.timeSlot.flatMap((slot) => slot.employeeId),
                ),
            );
            const employeeIds = [
                ...new Set([...oldEmployeeIds, ...newEmployeeIds]),
            ];

            const isSync = await this.sync(
                pharmacyId,
                transaction,
                employeeIds,
                data,
            );
            if (!isSync) {
                throw new ApiError(
                    "some employee id has wrong syntax or don´t exists",
                    "ValidationError",
                    400,
                );
            }

            const rows: WeeklyScheduleRow[] = [];
            for (const item of data) {
                const key = `${item.year}:${item.month}:${item.startDay}`;
                const existingRows = existingByWeek.get(key) ?? [];
                const existing = existingRows[0];
                const values = {
                    year: item.year,
                    month: item.month,
                    start_day: item.startDay,
                    days_of_week: JSON.stringify(item.daysOfWeek),
                    pharmacy_id: pharmacyId,
                };

                if (existing) {
                    const updatedRows = await transaction<WeeklyScheduleRow>(
                        this.tableName,
                    )
                        .where({ id: existing.id, pharmacy_id: pharmacyId })
                        .update(values)
                        .returning("*");
                    const updated = updatedRows[0];
                    if (!updated) {
                        throw new Error(
                            `Could not update weekly schedule ${existing.id}`,
                        );
                    }
                    rows.push(updated);

                    const duplicateIds = existingRows
                        .slice(1)
                        .map((row) => row.id);
                    if (duplicateIds.length > 0) {
                        await transaction(this.tableName)
                            .where({ pharmacy_id: pharmacyId })
                            .whereIn("id", duplicateIds)
                            .del();
                    }
                    continue;
                }

                const insertedRows = await transaction<WeeklyScheduleRow>(
                    this.tableName,
                )
                    .insert(values)
                    .returning("*");
                const inserted = insertedRows[0];
                if (!inserted) {
                    throw new Error("Could not create weekly schedule");
                }
                rows.push(inserted);
            }

            return rows.map((row) => this.toDomain(row));
        });
    }

    async delete(pharmacyId: number, id: number): Promise<number> {
        return await connection(this.tableName)
            .where({ id, pharmacy_id: pharmacyId })
            .del();
    }

    async getAllData(pharmacyId: number): Promise<WeeklySchedule[]> {
        const rows = await connection(this.tableName)
            .where({ pharmacy_id: pharmacyId })
            .select("*");
        return rows.map((row) => this.toDomain(row));
    }

    async findById(
        pharmacyId: number,
        id: number,
    ): Promise<WeeklySchedule | null> {
        const row = await connection<WeeklyScheduleRow>(this.tableName)
            .where({ id, pharmacy_id: pharmacyId })
            .first();
        return row ? this.toDomain(row) : null;
    }
}
