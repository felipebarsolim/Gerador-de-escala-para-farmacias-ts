import { ErrorRequestHandler } from "express";
import { ApiError } from "../utils/APIerror.js";

export const errorHandler: ErrorRequestHandler = (err, req, res, next) => {
    if (res.headersSent) return next(err);

    if (err instanceof ApiError) {
        return res.status(err.statusCode).json({
            status: "Error",
            type: err.type,
            message: err.message,
        });
    }

    if (err instanceof SyntaxError && "body" in err) {
        return res.status(400).json({
            status: "error",
            type: "InvalidJsonError",
            message: "Malformed JSON payload",
        });
    }

    console.error("[UNHANDLED_ERROR]", {
        method: req.method,
        path: req.originalUrl,
        error: err,
    });

    return res.status(500).json({
        status: "error",
        type: "InternalServerError",
        message: "Internal Server Error",
    });
};
