import { Router } from "express";
import { KnexUserRepository } from "../databases/better-sqlite/repositories/User.repository.js";
import { AuthService } from "../services/Auth.service.js";
import { AuthController } from "../controllers/Auth.controller.js";

const authRoutes = Router();

const authRepository = new KnexUserRepository();
const authService = new AuthService(authRepository);
const authController = new AuthController(authService);

authRoutes.post("/auth/login", (req, res, next) =>
    authController.login(req, res, next),
);

export default authRoutes;
