import { User } from "../entities/User.js";
import { UserRepository } from "../repositories/UserRepository.js";
import { ApiError } from "../utils/APIerror.js";
import { verifyPassword } from "../utils/password.js";

const DUMMY_HASH = "00000000000000000000000000000000:" + "0".repeat(128);

export class AuthService {
    constructor(private readonly userRepository: UserRepository) {}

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
}
