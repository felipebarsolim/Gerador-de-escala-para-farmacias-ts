import { Router } from "express";
import { KnexUserRepository } from "../databases/better-sqlite/repositories/User.repository.js";
import { AuthService } from "../services/Auth.service.js";
import { AuthController } from "../controllers/Auth.controller.js";
import { KnexRefreshTokenRepository } from "../databases/better-sqlite/repositories/RefreshTokenRepository.js";
import { requireAuth } from "../middlewares/requireAuth.js";
import { loginRateLimit } from "../middlewares/loginRateLimit.js";
import { KnexPharmacyRepository } from "../databases/better-sqlite/repositories/Pharmacy.respository.js";
import { KnexSignUpRepository } from "../databases/better-sqlite/repositories/SignInRepository.js";
import { requirePermission } from "../middlewares/requirePermission.js";

const authRoutes = Router();

const authRepository = new KnexUserRepository();
const refreshTokenRepository = new KnexRefreshTokenRepository();
const pharmacyRepository = new KnexPharmacyRepository();
const signUpRepository = new KnexSignUpRepository(
    authRepository,
    pharmacyRepository,
);
const authService = new AuthService(
    authRepository,
    refreshTokenRepository,
    signUpRepository,
    pharmacyRepository,
);
const authController = new AuthController(authService);

authRoutes.post("/auth/signup", loginRateLimit, (req, res, next) =>
    authController.signUpWithoutInviteCode(req, res, next),
);
authRoutes.post("/auth/join", loginRateLimit, (req, res, next) =>
    authController.join(req, res, next),
);
authRoutes.post("/auth/login", loginRateLimit, (req, res, next) =>
    authController.login(req, res, next),
);
authRoutes.post("/auth/refresh", (req, res, next) =>
    authController.refresh(req, res, next),
);
authRoutes.post("/auth/logout", (req, res, next) =>
    authController.logout(req, res, next),
);
authRoutes.get("/auth/me", requireAuth, (req, res, next) =>
    authController.me(req, res, next),
);
authRoutes.get(
    "/auth/pending-users",
    requireAuth,
    requirePermission("pharmacy:list-pending"),
    (req, res, next) => authController.listPendingUsers(req, res, next),
);
authRoutes.patch(
    "/auth/pending-users/:id",
    requireAuth,
    requirePermission("pharmacy:approve"),
    (req, res, next) => authController.reviewPendingUser(req, res, next),
);
authRoutes.post(
    "/auth/generate-invite-code",
    requireAuth,
    requirePermission("pharmacy:invite"),
    (req, res, next) => authController.generateInviteCode(req, res, next),
);

export default authRoutes;
