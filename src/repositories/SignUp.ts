import type { User } from "../entities/User.js";
import type { UserStatus } from "./UserRepository.js";

export interface SignUp {
    name: string;
    email: string;
    password: string;
    pharmacyName: string;
}

export interface CreateSignInDto extends SignUp {
    pharmacyInvite?: string;
    role: string;
    status: UserStatus;
}

export interface SignInRepository {
    create(data: CreateSignInDto): Promise<User | null>;
}
