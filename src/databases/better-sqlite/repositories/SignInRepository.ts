import { User } from "../../../entities/User.js";
import { PharmacyRepository } from "../../../repositories/PharmacyRepository.js";
import {
    CreateSignInDto,
    SignInRepository,
} from "../../../repositories/SignUp.js";
import { UserRepository } from "../../../repositories/UserRepository.js";
import { hashPassword } from "../../../utils/password.js";
import connection from "../connection.js";

export class KnexSignUpRepository implements SignInRepository {
    constructor(
        private readonly userRepository: UserRepository,
        private readonly pharmacyRepository: PharmacyRepository,
    ) {}

    async create(data: CreateSignInDto): Promise<User | null> {
        if (data.pharmacyInvite !== undefined) {
            throw new Error("Pharmacy invite sign-up is not supported");
        }

        const passwordHash = await hashPassword(data.password);
        return connection.transaction(async (transaction) => {
            const newPharmacy = await this.pharmacyRepository.create(
                data.pharmacyName,
                transaction,
            );
            const newUser = await this.userRepository.create(
                data.name,
                data.email,
                passwordHash,
                newPharmacy.id,
                data.role,
                data.status,
                transaction,
            );

            if (!newUser) {
                throw new Error("Could not create user");
            }

            return newUser;
        });
    }
}
