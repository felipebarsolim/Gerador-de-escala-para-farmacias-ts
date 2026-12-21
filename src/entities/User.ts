import { IUser } from "../repositories/UserRepository.js";

export class User implements IUser {
    constructor(
        public id: number,
        public name: string,
        public email: string,
        public passwordHash: string,
        public pharmacyId: number,
    ) {}
}
