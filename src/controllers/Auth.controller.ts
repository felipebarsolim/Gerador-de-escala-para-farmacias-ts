import { AuthService } from "../services/Auth.service.js";
import { Request, Response, NextFunction } from "express";
import type { AuthenticatedRequest } from "../middlewares/requireAuth.js";
import { ApiError } from "../utils/APIerror.js";
import {
    clearAuthCookies,
    readCookie,
    setAuthCookies,
} from "../utils/cookies.js";
import type { IUser, UserRole } from "../repositories/UserRepository.js";
import { permissionsForRole } from "../utils/permissions.js";

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

function toPublicUser(user: IUser) {
    return {
        id: user.id,
        name: user.name,
        email: user.email,
        pharmacyId: user.pharmacyId,
        role: user.role,
        status: user.status,
    };
}

export class AuthController {
    constructor(private readonly authService: AuthService) {}
    async login(
        req: Request,
        res: Response,
        next: NextFunction,
    ): Promise<void> {
        try {
            const { email, password } = req.body ?? {};
            if (!email || !password)
                throw new ApiError(
                    "Credentials is required",
                    "ValidationError",
                    400,
                );
            if (typeof email !== "string" || typeof password !== "string") {
                throw new ApiError(
                    "Credentials type wrong. Must bto be string",
                    "ValidationError",
                    400,
                );
            }
            if (email.trim() === "" || password.trim() === "") {
                throw new ApiError(
                    "Credentials must to be non-empty",
                    "ValidationError",
                    400,
                );
            }

            const user = await this.authService.login(email, password);
            const pharmacyName = await this.authService.getPharmacyName(
                user.pharmacyId,
            );
            const session = await this.authService.issueSession(user);
            setAuthCookies(res, session.accessToken, session.refreshToken);
            res.status(200).json({
                id: user.id,
                name: user.name,
                email: user.email,
                pharmacyId: user.pharmacyId,
                pharmacyName,
                role: user.role,
                permissions: permissionsForRole(user.role),
            });
        } catch (err) {
            next(err);
        }
    }

    async signUpWithoutInviteCode(
        req: Request,
        res: Response,
        next: NextFunction,
    ): Promise<void> {
        try {
            const { name, email, password, pharmacyName } = req.body ?? {};

            if (
                typeof name !== "string" ||
                typeof email !== "string" ||
                typeof password !== "string" ||
                typeof pharmacyName !== "string"
            ) {
                throw new ApiError(
                    "Name, email, password and pharmacyName are required",
                    "ValidationError",
                    400,
                );
            }

            const user = await this.authService.signUpWithoutdInviteCode({
                name,
                email,
                password,
                pharmacyName,
            });

            const pharmacyDisplayName = await this.authService.getPharmacyName(
                user.pharmacyId,
            );
            const session = await this.authService.issueSession(user);
            setAuthCookies(res, session.accessToken, session.refreshToken);
            res.status(201).json({
                id: user.id,
                name: user.name,
                email: user.email,
                pharmacyId: user.pharmacyId,
                pharmacyName: pharmacyDisplayName,
                role: user.role,
                permissions: permissionsForRole(user.role),
            });
        } catch (err) {
            next(err);
        }
    }

    async refresh(
        req: Request,
        res: Response,
        next: NextFunction,
    ): Promise<void> {
        try {
            const token = readCookie(req, "refresh_token");
            if (!token)
                throw new ApiError("Unauthorized Request", "Unauthorized", 401);
            const session = await this.authService.refresh(token);
            setAuthCookies(res, session.accessToken, session.refreshToken);
            res.status(200).json({ ok: true });
        } catch (err) {
            next(err);
        }
    }

    async me(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const userId = (req as AuthenticatedRequest).auth?.userId;
            if (typeof userId !== "number") {
                throw new ApiError("Unauthorized Request", "Unauthorized", 401);
            }
            const user = await this.authService.getCurrentUser(userId);

            if (user.status !== "active") {
                throw new ApiError(
                    "You do not have permission to do this",
                    "Forbidden",
                    403,
                );
            }

            const pharmacyName = await this.authService.getPharmacyName(
                user.pharmacyId,
            );
            res.status(200).json({
                id: user.id,
                name: user.name,
                email: user.email,
                pharmacyId: user.pharmacyId,
                pharmacyName,
                role: user.role,
                permissions: permissionsForRole(user.role),
            });
        } catch (err) {
            next(err);
        }
    }

    async logout(
        req: Request,
        res: Response,
        next: NextFunction,
    ): Promise<void> {
        try {
            await this.authService.logout(readCookie(req, "refresh_token"));
            clearAuthCookies(res);
            res.status(200).json({ ok: true });
        } catch (err) {
            next(err);
        }
    }

    async generateInviteCode(req: Request, res: Response, next: NextFunction) {
        try {
            const pharmacyId = (req as AuthenticatedRequest).auth?.pharmacyId;
            if (typeof pharmacyId !== "number") {
                throw new ApiError("Unauthorized Request", "Unauthorized", 401);
            }
            const code =
                await this.authService.generatePharmacyInviteCode(pharmacyId);
            res.status(200).json({ inviteCode: code });
        } catch (err) {
            next(err);
        }
    }

    async join(req: Request, res: Response, next: NextFunction) {
        try {
            const { name, email, password, inviteCode } = req.body ?? {};
            if (
                typeof name !== "string" ||
                typeof email !== "string" ||
                typeof password !== "string" ||
                typeof inviteCode !== "string"
            ) {
                throw new ApiError(
                    "Name, email, password and inviteCode are required",
                    "ValidationError",
                    400,
                );
            }
            await this.authService.joinPharmacy({
                name,
                email,
                password,
                inviteCode,
            });
            res.status(201).json({ status: "pending" });
        } catch (err) {
            next(err);
        }
    }

    async listPendingUsers(
        req: Request,
        res: Response,
        next: NextFunction,
    ): Promise<void> {
        try {
            const pharmacyId = (req as AuthenticatedRequest).auth?.pharmacyId;
            if (typeof pharmacyId !== "number") {
                throw new ApiError("Unauthorized Request", "Unauthorized", 401);
            }

            const pendingUsers =
                await this.authService.listPendingUsers(pharmacyId);

            res.status(200).json(pendingUsers.map(toPublicUser));
        } catch (err) {
            next(err);
        }
    }

    async reviewPendingUser(
        req: Request,
        res: Response,
        next: NextFunction,
    ): Promise<void> {
        try {
            const pharmacyId = (req as AuthenticatedRequest).auth?.pharmacyId;
            if (typeof pharmacyId !== "number") {
                throw new ApiError("Unauthorized Request", "Unauthorized", 401);
            }

            const body: unknown = req.body ?? {};
            if (!isRecord(body)) {
                throw new ApiError(
                    "Request body must be an object",
                    "ValidationError",
                    400,
                );
            }

            const { userId, decision, role } = body;

            if (
                typeof userId !== "number" ||
                !Number.isSafeInteger(userId) ||
                userId <= 0
            ) {
                throw new ApiError(
                    "User ID must be a positive integer",
                    "ValidationError",
                    400,
                );
            }
            if (decision !== "approve" && decision !== "reject") {
                throw new ApiError(
                    "decision must be approve or reject",
                    "ValidationError",
                    400,
                );
            }

            let targetRole: UserRole = "viewer";
            if (role !== undefined) {
                if (
                    role !== "owner" &&
                    role !== "editor" &&
                    role !== "viewer"
                ) {
                    throw new ApiError(
                        "role must be owner, editor or viewer",
                        "ValidationError",
                        400,
                    );
                }
                targetRole = role;
            }

            const updated = await this.authService.reviewPendingUser(
                pharmacyId,
                userId,
                decision,
                targetRole,
            );
            res.status(200).json(toPublicUser(updated));
        } catch (err) {
            next(err);
        }
    }
}
