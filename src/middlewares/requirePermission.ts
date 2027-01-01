import type { NextFunction, Response } from "express";
import type { Permission } from "../repositories/UserRepository.js";
import type { AuthenticatedRequest } from "./requireAuth.js";
import { ApiError } from "../utils/APIerror.js";
import { hasPermission } from "../utils/permissions.js";

export const requirePermission =
    (permission: Permission) =>
    (req: AuthenticatedRequest, _res: Response, next: NextFunction): void => {
        const role = req.auth?.role;
        if (!role) {
            next(new ApiError("Unauthorized Request", "Unauthorized", 401));
            return;
        }

        if (!hasPermission(role, permission)) {
            next(
                new ApiError(
                    "You do not have permission for this action",
                    "Forbidden",
                    403,
                ),
            );
            return;
        }
        next();
    };
