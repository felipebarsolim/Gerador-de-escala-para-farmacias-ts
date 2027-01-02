import { User } from "../../../entities/User.js";
import {
    IUser,
    UserRepository,
    UserRole,
    UserStatus,
} from "../../../repositories/UserRepository.js";
import connection from "../connection.js";

interface UserRow {
    id: number;
    name: string;
    email: string;
    password_hash: string;
    pharmacy_id: number;
    role: UserRole;
    status: UserStatus;
}

export class KnexUserRepository implements UserRepository {
    private readonly tableName = "users";
    private toDomain(row: UserRow): User {
        return new User(
            row.id,
            row.name,
            row.email,
            row.password_hash,
            row.pharmacy_id,
            row.role,
            row.status,
        );
    }

    async create(
        name: string,
        email: string,
        passwordHash: string,
        pharmacyId: number,
        role: UserRole,
        status: UserStatus,
        transaction = connection,
    ): Promise<IUser> {
        const [newUser] = await transaction(this.tableName)
            .insert({
                name,
                email,
                password_hash: passwordHash,
                pharmacy_id: pharmacyId,
                role,
                status,
            })
            .returning("*");
        return this.toDomain(newUser);
    }

    async findByEmail(email: string): Promise<IUser | null> {
        const user = await connection<UserRow>(this.tableName)
            .where({ email })
            .first();
        return user ? this.toDomain(user) : null;
    }

    async findById(id: number): Promise<IUser | null> {
        const user = await connection<UserRow>(this.tableName)
            .where({ id })
            .first();
        return user ? this.toDomain(user) : null;
    }

    async findPendingByPharmacy(pharmacyId: number): Promise<IUser[]> {
        const rows = await connection<UserRow>(this.tableName)
            .where({ pharmacy_id: pharmacyId, status: "pending" })
            .orderBy("id", "asc");
        return rows.map((row) => this.toDomain(row));
    }

    async updateStatus(
        userId: number,
        pharmacyId: number,
        status: UserStatus,
        role: UserRole,
    ): Promise<IUser | null> {
        const [updated] = await connection(this.tableName)
            .where({ id: userId, pharmacy_id: pharmacyId, status: "pending" })
            .update({ status, role })
            .returning("*");
        return updated ? this.toDomain(updated) : null;
    }
}
