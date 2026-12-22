import { Request, Response, NextFunction } from "express";
import { ApiError } from "../utils/APIerror.js";

const WINDOW_MS = 15 * 60 * 1000;

const MAX_FAILURES = 5;

const attempts = new Map<string, { count: number; windowStart: number }>();

export const loginRateLimit = (
    req: Request,
    res: Response,
    next: NextFunction,
): void => {
    const email =
        typeof req.body?.email === "string"
            ? req.body.email.trim().toLowerCase()
            : "";
    const key = `${req.ip}:${email}`;
    const now = Date.now();

    let entry = attempts.get(key);
    if (entry && now - entry.windowStart > WINDOW_MS) {
        attempts.delete(key);
        entry = undefined;
    }

    if (entry && entry.count >= MAX_FAILURES) {
        next(
            new ApiError(
                "Too many login attempts, try again later",
                "TooManyRequests",
                429,
            ),
        );
        return;
    }

    res.on("finish", () => {
        if (res.statusCode === 401) {
            const current = attempts.get(key);
            if (current && Date.now() - current.windowStart <= WINDOW_MS) {
                current.count += 1;
            } else {
                attempts.set(key, { count: 1, windowStart: Date.now() });
            }
        } else if (res.statusCode === 200) {
            attempts.delete(key);
        }
    });
    next();
};
