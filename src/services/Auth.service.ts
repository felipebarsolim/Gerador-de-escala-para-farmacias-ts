import { User } from "../entities/User.js";
import { PharmacyRepository } from "../repositories/PharmacyRepository.js";
import type { RefreshTokenRepository } from "../repositories/RefreshTokenRepository.js";
import type { SignInRepository, SignUp } from "../repositories/SignUp.js";
import type {
    IUser,
    UserRepository,
    UserRole,
} from "../repositories/UserRepository.js";
import { ApiError } from "../utils/APIerror.js";
import { generateInviteCode, hashInviteCode } from "../utils/inviteCode.js";
import { signAuthToken } from "../utils/jwt.js";
import { hashPassword, verifyPassword } from "../utils/password.js";
import {
    generateRefreshToken,
    hashRefreshToken,
    REFRESH_TTL_MS,
} from "../utils/refreshToken.js";

const DUMMY_HASH = "00000000000000000000000000000000:" + "0".repeat(128);

export interface Session {
    accessToken: string;
    refreshToken: string;
}

export class AuthService {
    constructor(
        private readonly userRepository: UserRepository,
        private readonly refreshTokenRepository: RefreshTokenRepository,
        private readonly signUpRepository: SignInRepository,
        private readonly pharmacyRepository: PharmacyRepository,
    ) {}

    async login(email: string, password: string): Promise<User> {
        const normalizedEmail = email.trim().toLowerCase();
        const user = await this.userRepository.findByEmail(normalizedEmail);
        const ok = await verifyPassword(
            password,
            user?.passwordHash ?? DUMMY_HASH,
        );
        if (!ok || user === null) {
            throw new ApiError("Invalid credentials", "Unauthorized", 401);
        }
        if (user.status === "pending") {
            throw new ApiError("Account pending approval", "Forbidden", 403);
        }

        if (user.status === "rejected") {
            throw new ApiError("Accout rejected", "Forbidden", 403);
        }
        return user;
    }

    async getCurrentUser(userId: number): Promise<IUser> {
        const user = await this.userRepository.findById(userId);
        if (!user) {
            throw new ApiError("Unauthorized Request", "Unauthorized", 401);
        }
        return user;
    }

    async getPharmacyName(pharmacyId: number): Promise<string> {
        const pharmacy = await this.pharmacyRepository.findById(pharmacyId);
        if (!pharmacy) {
            throw new ApiError("Pharmacy not found", "NotFound", 404);
        }
        return pharmacy.name;
    }

    async issueSession(user: User): Promise<Session> {
        const refreshToken = generateRefreshToken();
        await this.refreshTokenRepository.create(
            user.id,
            hashRefreshToken(refreshToken),
            new Date(Date.now() + REFRESH_TTL_MS),
        );
        return {
            accessToken: signAuthToken({
                userId: user.id,
                pharmacyId: user.pharmacyId,
                role: user.role,
            }),
            refreshToken,
        };
    }

    async generatePharmacyInviteCode(pharmacyId: number): Promise<string> {
        const code = generateInviteCode();
        await this.pharmacyRepository.setInviteCodeHash(
            pharmacyId,
            hashInviteCode(code),
        );
        return code;
    }

    async joinPharmacy(dto: {
        name: string;
        email: string;
        password: string;
        inviteCode: string;
    }): Promise<User> {
        const name = dto.name.trim();
        const email = dto.email.trim().toLowerCase();

        if (!name) {
            throw new ApiError("Name is required", "ValidationError", 400);
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            throw new ApiError("Invalid email", "ValidationError", 400);
        }
        if (dto.password.length < 8) {
            throw new ApiError(
                "Password must have at least 8 characters",
                "ValidationError",
                400,
            );
        }

        const pharmacy = await this.pharmacyRepository.findByInviteCodeHash(
            hashInviteCode(dto.inviteCode),
        );
        if (!pharmacy) {
            throw new ApiError("Invalid invite code", "ValidationError", 400);
        }
        const existing = await this.userRepository.findByEmail(email);
        if (existing) {
            throw new ApiError("Email already registered", "Conflict", 409);
        }

        const passwordHash = await hashPassword(dto.password);
        const user = await this.userRepository.create(
            name,
            email,
            passwordHash,
            pharmacy.id,
            "viewer",
            "pending",
        );

        if (!user) {
            throw new ApiError("Could not create user", "ValidationError", 400);
        }

        return user as User;
    }

    async listPendingUsers(pharmacyId: number): Promise<IUser[]> {
        return this.userRepository.findPendingByPharmacy(pharmacyId);
    }

    async reviewPendingUser(
        pharmacyId: number,
        userId: number,
        decision: "approve" | "reject",
        role: UserRole = "viewer",
    ): Promise<IUser> {
        const updated = await this.userRepository.updateStatus(
            userId,
            pharmacyId,
            decision === "approve" ? "active" : "rejected",
            role,
        );
        if (!updated) {
            throw new ApiError("Pending user not found", "NotFound", 404);
        }
        return updated;
    }

    async signUpWithoutdInviteCode(dto: SignUp): Promise<User> {
        const name = dto.name.trim();
        const email = dto.email.trim().toLowerCase();
        const pharmacyName = dto.pharmacyName.trim();
        const role = "owner";
        const status = "active";

        if (!name || !pharmacyName) {
            throw new ApiError(
                "Name and pharmacy name are required",
                "ValidationError",
                400,
            );
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            throw new ApiError("Invalid email", "ValidationError", 400);
        }
        if (dto.password.length < 8) {
            throw new ApiError(
                "Password mus have at least 8 characters",
                "ValidationError",
                400,
            );
        }

        const existing = await this.userRepository.findByEmail(email);
        if (existing) {
            throw new ApiError("Email already registered", "Conflict", 409);
        }

        const newUser = await this.signUpRepository.create({
            name,
            email,
            pharmacyName,
            password: dto.password,
            role,
            status,
        });

        if (newUser === null) {
            throw new ApiError(
                "Not possible create user",
                "ValidationError",
                400,
            );
        }

        return newUser;
    }

    async refresh(refreshToken: string): Promise<Session> {
        const record = await this.refreshTokenRepository.findByHash(
            hashRefreshToken(refreshToken),
        );

        if (!record) {
            throw new ApiError("Unauthorized Request", "Unauthorized", 401);
        }
        if (record.revokedAt) {
            await this.refreshTokenRepository.revokeAllForUser(
                record.userId,
                new Date(),
            );
            throw new ApiError("Unauthorized request", "Unauthorized", 401);
        }
        if (record.expiresAt.getTime() <= Date.now()) {
            throw new ApiError("Unauthorized request", "Unauthorized", 401);
        }
        const user = await this.userRepository.findById(record.userId);

        if (!user) {
            throw new ApiError("Unauthorized request", "Unauthorized", 401);
        }

        if (user.status !== "active") {
            await this.refreshTokenRepository.revokeAllForUser(
                record.userId,
                new Date(),
            );
            throw new ApiError(
                "You do not have permission to do this",
                "Forbidden",
                403,
            );
        }
        await this.refreshTokenRepository.revoke(record.id, new Date());
        return this.issueSession(user);
    }

    async logout(refreshToken: string | null): Promise<void> {
        if (!refreshToken) return;
        const record = await this.refreshTokenRepository.findByHash(
            hashRefreshToken(refreshToken),
        );

        if (record && !record.revokedAt) {
            await this.refreshTokenRepository.revoke(record.id, new Date());
        }
    }
}
