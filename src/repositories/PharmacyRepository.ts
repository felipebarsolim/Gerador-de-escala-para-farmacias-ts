import type { Knex } from "knex";

export interface IPharmacy {
    id: number;
    name: string;
}

export interface PharmacyRepository {
    create(name: string, transaction?: Knex.Transaction): Promise<IPharmacy>;
    findFirst(): Promise<IPharmacy | null>;
    findById(id: number): Promise<IPharmacy | null>;
    findByInviteCodeHash(hash: string): Promise<IPharmacy | null>;
    setInviteCodeHash(pharmacyId: number, hash: string): Promise<void>;
}
