import { IPharmacy } from "../repositories/PharmacyRepository.js";

export class Pharmacy implements IPharmacy {
    constructor(
        public id: number,
        public name: string,
    ) {}
}
