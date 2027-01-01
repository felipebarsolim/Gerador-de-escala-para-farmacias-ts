import type { Knex } from "knex";

export type UserStatus = "active" | "pending" | "rejected";

export type UserRole = "owner" | "editor" | "viewer";

export interface IUser {
    id: number;
    name: string;
    email: string;
    passwordHash: string;
    pharmacyId: number;
    role: UserRole;
    status: UserStatus;
}

export interface UserRepository {
    create(
        name: string,
        email: string,
        passwordHash: string,
        pharmacyId: number,
        role: UserRole,
        status: UserStatus,
        transaction?: Knex.Transaction,
    ): Promise<IUser | null>;
    findByEmail(email: string): Promise<IUser | null>;
    findById(id: number): Promise<IUser | null>;
    findPendingByPharmacy(pharmacyId: number): Promise<IUser[]>;
    updateStatus(
        userId: number,
        pharmacyId: number,
        status: UserStatus,
        role: UserRole,
    ): Promise<IUser | null>;
}

export const PERMISSIONS = {
    owner: [
        "employee:read",
        "employee:create",
        "employee:update",
        "employee:delete",
        "task:read",
        "task:create",
        "task:update",
        "task:delete",
        "traffic:read",
        "traffic:create",
        "traffic:update",
        "traffic:delete",
        "schedule:read",
        "schedule:create",
        "schedule:delete",
        "pharmacy:invite",
        "pharmacy:approve",
        "pharmacy:list-pending",
    ],
    editor: [
        "employee:read",
        "employee:create",
        "employee:update",
        "employee:delete",
        "task:read",
        "task:create",
        "task:update",
        "task:delete",
        "traffic:read",
        "traffic:create",
        "traffic:update",
        "traffic:delete",
        "schedule:read",
        "schedule:create",
        "schedule:delete",
    ],
    viewer: ["employee:read", "task:read", "traffic:read", "schedule:read"],
} as const satisfies Record<UserRole, readonly string[]>;

export type Permission = (typeof PERMISSIONS)[UserRole][number];
