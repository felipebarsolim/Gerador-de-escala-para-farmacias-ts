import type { Knex } from "knex";

export type UserStatus = "active" | "pending" | "rejected";

export interface IUser {
    id: number;
    name: string;
    email: string;
    passwordHash: string;
    pharmacyId: number;
    role: string;
    status: UserStatus;
}

export interface UserRepository {
    create(
        name: string,
        email: string,
        passwordHash: string,
        pharmacyId: number,
        role: string,
        status: UserStatus,
        transaction?: Knex.Transaction,
    ): Promise<IUser | null>;
    findByEmail(email: string): Promise<IUser | null>;
    findById(id: number): Promise<IUser | null>;
}
