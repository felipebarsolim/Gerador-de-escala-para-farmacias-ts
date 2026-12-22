export interface IUser {
    id: number;
    name: string;
    email: string;
    passwordHash: string;
    pharmacyId: number;
}

export interface UserRepository {
    create(
        name: string,
        email: string,
        passwordHash: string,
        pharmacyId: number,
    ): Promise<IUser>;
    findByEmail(email: string): Promise<IUser | null>;
    findById(id: number): Promise<IUser | null>;
}
