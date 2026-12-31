import { User } from "../entities/User.js";
import { RefreshTokenRepository } from "../repositories/RefreshTokenRepository.js";
import { IUser, UserRepository } from "../repositories/UserRepository.js";
import { ApiError } from "../utils/APIerror.js";
import { signAuthToken } from "../utils/jwt.js";
import { verifyPassword } from "../utils/password.js";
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
        return user;
    }

    async getCurrentUser(userId: number): Promise<IUser> {
        const user = await this.userRepository.findById(userId);
        if (!user) {
            throw new ApiError("Unauthorized Request", "Unauthorized", 401);
        }
        return user;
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
            }),
            refreshToken,
        };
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
