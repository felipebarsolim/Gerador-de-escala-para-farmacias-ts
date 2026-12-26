import { NextFunction, Request, Response } from "express";
import { AuthPayload, verifyAuthToken } from "../utils/jwt.js";
import { readCookie } from "../utils/cookies.js";
import { ApiError } from "../utils/APIerror.js";

export interface AuthenticatedRequest extends Request {
    auth?: AuthPayload;
}

export const requireAuth = (
    req: AuthenticatedRequest,
    _res: Response,
    next: NextFunction,
): void => {
    const token = readCookie(req, "auth_token");
    const payload = token ? verifyAuthToken(token) : null;
    if (!payload) {
        next(new ApiError("Unauthorized Request", "Unauthorized", 401));
        return;
    }
    req.auth = payload;
    next();
};

export const getPharmacyId = (req: AuthenticatedRequest): number => {
    if (!req.auth) {
        throw new ApiError("Unauthorized Request", "Unauthorized", 401);
    }
    return req.auth.pharmacyId;
};
