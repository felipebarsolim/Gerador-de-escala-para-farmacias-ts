import type { NextFunction, Request, Response } from "express";
import type {
    CreateWeeklyScheduleData,
    IDayOfWeek,
    ITimeSlot,
} from "../entities/WeeklySchedule.js";
import { WeeklyScheduleService } from "../services/WeeklySchedule.service.js";
import { ApiError } from "../utils/APIerror.js";
import { getPharmacyId } from "../middlewares/requireAuth.js";
import { isValidWeeklyScheduleStartDate } from "../utils/weeklyScheduleDateRange.js";

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isIntegerInRange(
    value: unknown,
    min: number,
    max: number,
): value is number {
    return (
        typeof value === "number" &&
        Number.isSafeInteger(value) &&
        value >= min &&
        value <= max
    );
}

function isEmployeeId(value: unknown): value is string {
    return typeof value === "string" && value.trim().length > 0;
}

function invalidPayload(message: string): never {
    throw new ApiError(message, "ValidationError", 400);
}

function parseTimeSlot(value: unknown, path: string): ITimeSlot {
    if (!isRecord(value)) {
        return invalidPayload(`${path} must be an object`);
    }

    const id = value.id;
    const hour = value.hour;
    const employeeId = value.employeeId;
    if (!isIntegerInRange(id, 1, Number.MAX_SAFE_INTEGER)) {
        return invalidPayload(`${path}.id must be a positive integer`);
    }
    if (!isIntegerInRange(hour, 7, 23)) {
        return invalidPayload(`${path}.hour must be an integer from 7 to 23`);
    }
    if (!Array.isArray(employeeId) || !employeeId.every(isEmployeeId)) {
        return invalidPayload(
            `${path}.employeeId must be an array of non-empty strings`,
        );
    }

    return { id, hour, employeeId };
}

function parseDayOfWeek(value: unknown, path: string): IDayOfWeek {
    if (!isRecord(value)) {
        return invalidPayload(`${path} must be an object`);
    }

    const id = value.id;
    const dayOfWeek = value.dayOfWeek;
    const timeSlot = value.timeSlot;
    if (!isIntegerInRange(id, 1, Number.MAX_SAFE_INTEGER)) {
        return invalidPayload(`${path}.id must be a positive integer`);
    }
    if (!isIntegerInRange(dayOfWeek, 0, 6)) {
        return invalidPayload(
            `${path}.dayOfWeek must be an integer from 0 to 6`,
        );
    }
    if (!Array.isArray(timeSlot) || timeSlot.length === 0) {
        return invalidPayload(`${path}.timeSlot must be a non-empty array`);
    }

    return {
        id,
        dayOfWeek,
        timeSlot: timeSlot.map((slot, index) =>
            parseTimeSlot(slot, `${path}.timeSlot[${index}]`),
        ),
    };
}

function parseWeeklySchedules(value: unknown): CreateWeeklyScheduleData[] {
    if (!Array.isArray(value) || value.length === 0) {
        return invalidPayload(
            "Body must be a non-empty array of weekly schedules",
        );
    }

    return value.map((schedule, index) => {
        const path = `body[${index}]`;
        if (!isRecord(schedule)) {
            return invalidPayload(`${path} must be an object`);
        }

        const year = schedule.year;
        const month = schedule.month;
        const startDay = schedule.startDay;
        const daysOfWeek = schedule.daysOfWeek;
        if (!isIntegerInRange(year, 1900, 9999)) {
            return invalidPayload(
                `${path}.year must be an integer from 1900 to 9999`,
            );
        }
        if (!isIntegerInRange(month, 1, 12)) {
            return invalidPayload(
                `${path}.month must be an integer from 1 to 12`,
            );
        }
        if (!isIntegerInRange(startDay, 1, 31)) {
            return invalidPayload(
                `${path}.startDay must be an integer from 1 to 31`,
            );
        }
        if (!isValidWeeklyScheduleStartDate(year, month, startDay)) {
            return invalidPayload(
                `${path}.startDay must be a valid day for the selected month and year`,
            );
        }
        if (!Array.isArray(daysOfWeek) || daysOfWeek.length === 0) {
            return invalidPayload(
                `${path}.daysOfWeek must be a non-empty array`,
            );
        }

        return {
            year,
            month,
            startDay,
            daysOfWeek: daysOfWeek.map((day, dayIndex) =>
                parseDayOfWeek(day, `${path}.daysOfWeek[${dayIndex}]`),
            ),
        };
    });
}

export class WeeklyScheduleController {
    constructor(
        private readonly weeklyScheduleService: WeeklyScheduleService,
    ) {}

    async getAllData(
        req: Request,
        res: Response,
        next: NextFunction,
    ): Promise<void> {
        try {
            const payload = await this.weeklyScheduleService.getAllData(
                getPharmacyId(req),
            );
            res.status(200).json(payload);
        } catch (err) {
            next(err);
        }
    }

    async create(
        req: Request,
        res: Response,
        next: NextFunction,
    ): Promise<void> {
        try {
            const data = parseWeeklySchedules(req.body);
            const payload = await this.weeklyScheduleService.create(
                getPharmacyId(req),
                data,
            );
            res.status(201).json(payload);
        } catch (err) {
            next(err);
        }
    }

    async findById(
        req: Request,
        res: Response,
        next: NextFunction,
    ): Promise<void> {
        try {
            const rawId = Array.isArray(req.params.id)
                ? req.params.id[0]
                : req.params.id;
            const id =
                typeof rawId === "string" && /^\d+$/.test(rawId)
                    ? Number(rawId)
                    : Number.NaN;
            if (!Number.isSafeInteger(id) || id <= 0) {
                throw new ApiError(
                    "Weekly schedule id must be a positive integer",
                    "ValidationError",
                    400,
                );
            }

            const weeklySchedule = await this.weeklyScheduleService.findById(
                getPharmacyId(req),
                id,
            );
            res.status(200).json(weeklySchedule);
        } catch (err) {
            next(err);
        }
    }

    async delete(
        req: Request,
        res: Response,
        next: NextFunction,
    ): Promise<void> {
        try {
            const rawId = Array.isArray(req.params.id)
                ? req.params.id[0]
                : req.params.id;
            const id =
                typeof rawId === "string" && /^\d+$/.test(rawId)
                    ? Number(rawId)
                    : Number.NaN;
            if (!Number.isSafeInteger(id) || id < 0) {
                throw new ApiError(
                    "Weekly schedule id must be a positive integer",
                    "ValidationError",
                    400,
                );
            }

            await this.weeklyScheduleService.delete(getPharmacyId(req), id);
            res.status(200).json();
        } catch (err) {
            next(err);
        }
    }
}
