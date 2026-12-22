import { Request, Response, NextFunction } from "express";
import "../config/env.js";

export const cors = (req: Request, res: Response, next: NextFunction): void => {
    const allowedOrigin =
        process.env.FRONTEND_ORIGIN ?? "http://localhost:5173";
    const origin = req.headers.origin;
    if (origin === allowedOrigin) {
        res.setHeader("Access-Control-Allow-Origin", origin);
        res.setHeader("Access-Control-Allow-Credentials", "true");
        res.setHeader("Vary", "Origin");
    }

    if (req.method === "OPTIONS") {
        res.setHeader(
            "Access-Control-Allow-Methods",
            "GET, POST, PATCH, DELETE, OPTIONS",
        );
        res.setHeader("AAccess-Control-Allow-Headers", "Content-Type");
        res.status(204).end();
        return;
    }
    next();
};
