import { AuthService } from "../services/Auth.service.js";
import { Request, Response, NextFunction } from "express";
import { ApiError } from "../utils/APIerror.js";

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
            res.status(200).json({
                id: user.id,
                name: user.name,
                email: user.email,
                pharmacyId: user.pharmacyId,
            });
        } catch (err) {
            next(err);
        }
    }
}
