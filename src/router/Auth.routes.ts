import { Router } from "express";
import { KnexUserRepository } from "../databases/better-sqlite/repositories/User.repository.js";
import { AuthService } from "../services/Auth.service.js";
import { AuthController } from "../controllers/Auth.controller.js";
import { KnexRefreshTokenRepository } from "../databases/better-sqlite/repositories/RefreshTokenRepository.js";
import {
    AuthenticatedRequest,
    requireAuth,
} from "../middlewares/requireAuth.js";
import { loginRateLimit } from "../middlewares/loginRateLimit.js";

const authRoutes = Router();

const authRepository = new KnexUserRepository();
const refreshTokenRepository = new KnexRefreshTokenRepository();
const authService = new AuthService(authRepository, refreshTokenRepository);
const authController = new AuthController(authService);

authRoutes.post("/auth/login", loginRateLimit, (req, res, next) =>
    authController.login(req, res, next),
);
authRoutes.post("/auth/refresh", (req, res, next) =>
    authController.refresh(req, res, next),
);
authRoutes.post("/auth/logout", (req, res, next) =>
    authController.logout(req, res, next),
);
authRoutes.get("/auth/me", requireAuth, (req, res) => {
    const { userId, pharmacyId } = (req as AuthenticatedRequest).auth!;
    res.status(200).json({ id: userId, pharmacyId });
});

export default authRoutes;
