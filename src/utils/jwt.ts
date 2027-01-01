import jwt from "jsonwebtoken";
import "../config/env.js";
import { UserRole } from "../repositories/UserRepository.js";

export interface AuthPayload {
    userId: number;
    pharmacyId: number;
    role: UserRole;
}

export const ACCESS_TTL_MS = 15 * 60 * 1000;

const secret = (): string => {
    const value = process.env.JWT_SECRET;
    if (!value || value.length < 32) {
        throw new Error("Short or empty JWT_SECRET(min 32 chars)");
    }
    return value;
};

export const signAuthToken = (payload: AuthPayload): string => {
    return jwt.sign(
        { pharmacyId: payload.pharmacyId, role: payload.role },
        secret(),
        {
            subject: String(payload.userId),
            expiresIn: "15m",
            algorithm: "HS256",
        },
    );
};

export const verifyAuthToken = (token: string): AuthPayload | null => {
    try {
        const decoded = jwt.verify(token, secret(), {
            algorithms: ["HS256"],
        });
        if (typeof decoded === "string") return null;
        const userId = Number(decoded.sub);
        const pharmacyId = decoded.pharmacyId;
        const role = decoded.role;
        if (
            !Number.isInteger(userId) ||
            typeof pharmacyId !== "number" ||
            (role !== "owner" && role !== "editor" && role !== "viewer")
        ) {
            return null;
        }
        return { userId, pharmacyId, role };
    } catch {
        return null;
    }
};
