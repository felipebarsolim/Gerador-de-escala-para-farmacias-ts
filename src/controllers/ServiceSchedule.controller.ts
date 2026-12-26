import type { NextFunction, Request, Response } from "express";
import type { startDayDTO } from "../repositories/CustomerTrafficRepository.js";
import { ServiceScheduleService } from "../services/ServiceSchedule.service.js";
import { ApiError } from "../utils/APIerror.js";
import { getPharmacyId } from "../middlewares/requireAuth.js";

function parseIntegerParam(
    value: string | string[] | undefined,
    name: string,
    min: number,
    max: number,
): number {
    const rawValue = typeof value === "string" ? value : undefined;
    const parsed = Number(rawValue);
    if (
        rawValue === undefined ||
        !/^-?\d+$/.test(rawValue) ||
        !Number.isSafeInteger(parsed) ||
        parsed < min ||
        parsed > max
    ) {
        throw new ApiError(
            `Invalid param '${name}' in URL`,
            "ValidationError",
            400,
        );
    }

    return parsed;
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseWeekday(value: unknown, name: string): startDayDTO {
    if (
        typeof value !== "number" ||
        !Number.isSafeInteger(value) ||
        value < 0 ||
        value > 6
    ) {
        throw new ApiError(
            `${name} must be an integer from 0 to 6`,
            "ValidationError",
            400,
        );
    }

    return value as startDayDTO;
}

export class ServiceScheduleController {
    constructor(
        private readonly serviceScheduleService: ServiceScheduleService,
    ) {}

    async create(
        req: Request,
        res: Response,
        next: NextFunction,
    ): Promise<void> {
        try {
            const body: unknown = req.body;
            if (!isRecord(body)) {
                throw new ApiError(
                    "Request body must be an object",
                    "ValidationError",
                    400,
                );
            }

            const startDay = parseWeekday(body.startDay, "startDay");
            const finalDay = parseWeekday(body.finalDay, "finalDay");
            if (startDay > finalDay) {
                throw new ApiError(
                    "startDay must be less than or equal to finalDay",
                    "ValidationError",
                    400,
                );
            }

            const schedule = await this.serviceScheduleService.create(
                getPharmacyId(req),
                startDay,
                finalDay,
            );
            res.status(201).json(schedule);
        } catch (err) {
            next(err);
        }
    }

    async getAllData(
        req: Request,
        res: Response,
        next: NextFunction,
    ): Promise<void> {
        try {
            const schedules = await this.serviceScheduleService.getAllData(
                getPharmacyId(req),
            );
            res.status(200).json(schedules);
        } catch (err) {
            next(err);
        }
    }

    async getById(
        req: Request,
        res: Response,
        next: NextFunction,
    ): Promise<void> {
        try {
            const id = parseIntegerParam(
                req.params.id,
                "id",
                1,
                Number.MAX_SAFE_INTEGER,
            );
            const schedule = await this.serviceScheduleService.getById(
                getPharmacyId(req),
                id,
            );
            res.status(200).json(schedule);
        } catch (err) {
            next(err);
        }
    }

    async getByDate(
        req: Request,
        res: Response,
        next: NextFunction,
    ): Promise<void> {
        try {
            const day = parseIntegerParam(req.params.day, "day", 0, 6);
            const schedule = await this.serviceScheduleService.getByDate(
                getPharmacyId(req),
                day,
            );
            res.status(200).json(schedule);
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
            const id = parseIntegerParam(
                req.params.id,
                "id",
                1,
                Number.MAX_SAFE_INTEGER,
            );
            await this.serviceScheduleService.delete(getPharmacyId(req), id);
            res.status(200).json();
        } catch (err) {
            next(err);
        }
    }

    async deleteByDay(
        req: Request,
        res: Response,
        next: NextFunction,
    ): Promise<void> {
        try {
            const day = parseIntegerParam(req.params.day, "day", 0, 6);
            await this.serviceScheduleService.deleteByDay(
                getPharmacyId(req),
                day,
            );
            res.status(200).json();
        } catch (err) {
            next(err);
        }
    }
}
