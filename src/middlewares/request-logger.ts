import { NextFunction, Request, Response } from "express";
import { randomUUID } from "node:crypto";
import { logger } from "../utils/logger.js";

export const requestLogger = (
    req: Request,
    res: Response,
    next: NextFunction,
) => {
    const requestId = randomUUID();
    const startedAt = Date.now();
    res.locals.requestId = requestId;
    res.setHeader("X-Request-id", requestId);

    res.on("finish", () => {
        logger.info(
            {
                requestId,
                method: req.method,
                path: req.path,
                status: res.statusCode,
                durationMs: Date.now() - startedAt,
            },
            "request",
        );
    });
    next();
};
