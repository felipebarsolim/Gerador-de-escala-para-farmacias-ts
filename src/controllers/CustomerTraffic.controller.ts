import { NextFunction, Request, Response } from "express";
import { CustomerTrafficService } from "../services/customerTraffic.service.js";
import type { startDayDTO } from "../repositories/CustomerTrafficRepository.js";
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
        typeof rawValue !== "string" ||
        !/^-?\d+$/.test(rawValue) ||
        !Number.isSafeInteger(parsed) ||
        parsed < min ||
        parsed > max
    )
        throw new ApiError(
            `Invalid param '${name}' in URL`,
            "ValidationError",
            400,
        );
    return parsed;
}

function isDayOfWeek(value: number): value is startDayDTO {
    return Number.isInteger(value) && value >= 0 && value <= 6;
}

export class CustomerTrafficController {
    constructor(
        private readonly customerTrafficService: CustomerTrafficService,
    ) {}
    async create(
        req: Request,
        res: Response,
        next: NextFunction,
    ): Promise<void> {
        try {
            const data: unknown = req.body;
            if (!Array.isArray(data) || data.length === 0)
                throw new ApiError(
                    "data payload must be a non-empty array",
                    "ValidationError",
                    400,
                );
            const customerTraffic = await this.customerTrafficService.create(
                getPharmacyId(req),
                data,
            );
            res.status(201).json(customerTraffic);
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
            await this.customerTrafficService.delete(getPharmacyId(req), id);
            res.status(200).json();
        } catch (err) {
            next(err);
        }
    }

    async findAll(
        req: Request,
        res: Response,
        next: NextFunction,
    ): Promise<void> {
        try {
            const customerTraffic = await this.customerTrafficService.findAll(
                getPharmacyId(req),
            );
            res.status(200).json(customerTraffic);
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
            const id = parseIntegerParam(
                req.params.id,
                "id",
                1,
                Number.MAX_SAFE_INTEGER,
            );
            const customerTraffic = await this.customerTrafficService.findById(
                getPharmacyId(req),
                id,
            );
            res.status(200).json(customerTraffic);
        } catch (err) {
            next(err);
        }
    }

    async findByHour(
        req: Request,
        res: Response,
        next: NextFunction,
    ): Promise<void> {
        try {
            const hour = parseIntegerParam(req.params.hour, "hour", 7, 23);
            const customerTraffic =
                await this.customerTrafficService.findByHour(
                    getPharmacyId(req),
                    hour,
                );
            res.status(200).json(customerTraffic);
        } catch (err) {
            next(err);
        }
    }

    async findBetweenDates(
        req: Request,
        res: Response,
        next: NextFunction,
    ): Promise<void> {
        try {
            const startDay = parseIntegerParam(
                req.params.startDay,
                "startDay",
                0,
                6,
            );
            const finalDay = parseIntegerParam(
                req.params.finalDay,
                "finalDay",
                0,
                6,
            );
            if (!isDayOfWeek(startDay) || !isDayOfWeek(finalDay))
                throw new ApiError(
                    "Day of week must be between 0 and 6",
                    "ValidationError",
                    400,
                );

            const customerTraffic =
                await this.customerTrafficService.findBetweenDates(
                    getPharmacyId(req),
                    startDay,
                    finalDay,
                );
            res.status(200).json(customerTraffic);
        } catch (err) {
            next(err);
        }
    }

    async update(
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

            const payload = req.body;
            const updated = await this.customerTrafficService.update(
                getPharmacyId(req),
                id,
                payload,
            );
            res.status(200).json(updated);
        } catch (err) {
            next(err);
        }
    }
}
