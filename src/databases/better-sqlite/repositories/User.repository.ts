import { User } from "../../../entities/User.js";
import { IUser, UserRepository } from "../../../repositories/UserRepository.js";
import connection from "../connection.js";

interface UserRow {
    id: number;
    name: string;
    email: string;
    password_hash: string;
    pharmacy_id: number;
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
        );
    }

    async create(
        name: string,
        email: string,
        passwordHash: string,
        pharmacyId: number,
    ): Promise<IUser> {
        const [newUser] = await connection(this.tableName)
            .insert({
                name,
                email,
                password_hash: passwordHash,
                pharmacy_id: pharmacyId,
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
}
