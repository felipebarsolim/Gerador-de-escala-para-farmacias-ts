import { ErrorRequestHandler } from "express";
import { ApiError } from "../utils/APIerror.js";
import { logger } from "../utils/logger.js";

export const errorHandler: ErrorRequestHandler = (err, req, res, next) => {
    if (res.headersSent) return next(err);

    if (err instanceof ApiError) {
        logger.warn(
            {
                requestId: res.locals.requestId,
                type: err.type,
                status: err.statusCode,
            },
            err.message,
        );

        return res.status(err.statusCode).json({
            status: "Error",
            type: err.type,
            message: err.message,
        });
    }

    if (err instanceof SyntaxError && "body" in err) {
        logger.warn({
            requestId: res.locals.requestId,
            type: "InvalidJsonError",
            status: 400,
        });

        return res.status(400).json({
            status: "error",
            type: "InvalidJsonError",
            message: "Malformed JSON payload",
        });
    }

    logger.error(
        {
            requestId: res.locals.requestId,
            err,
        },
        "UNHANDLED_ERROR",
    );

    return res.status(500).json({
        status: "error",
        type: "InternalServerError",
        message: "Internal Server Error",
    });
};
