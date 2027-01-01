import { Pharmacy } from "../../../entities/Pharmacy.js";
import {
    IPharmacy,
    PharmacyRepository,
} from "../../../repositories/PharmacyRepository.js";
import connection from "../connection.js";

interface PharmacyRow {
    id: number;
    name: string;
}

export class KnexPharmacyRepository implements PharmacyRepository {
    private readonly tableName = "pharmacies";
    private toDomain(row: PharmacyRow): Pharmacy {
        return new Pharmacy(row.id, row.name);
    }

    async create(name: string, transaction = connection): Promise<IPharmacy> {
        const [newPharmacy] = await transaction(this.tableName)
            .insert({
                name,
            })
            .returning("*");

        return this.toDomain(newPharmacy);
    }

    async findFirst(): Promise<IPharmacy | null> {
        const pharmacy = await connection(this.tableName)
            .select("*")
            .orderBy("id", "asc")
            .first();

        if (!pharmacy) return null;
        return pharmacy;
    }

    async findById(id: number): Promise<IPharmacy | null> {
        const pharmacy = await connection<PharmacyRow>(this.tableName)
            .where({ id })
            .first();
        return pharmacy ? this.toDomain(pharmacy) : null;
    }

    async findByInviteCodeHash(hash: string): Promise<IPharmacy | null> {
        const pharmacy = await connection(this.tableName)
            .where({ invite_code_hash: hash })
            .first();
        return pharmacy ? this.toDomain(pharmacy) : null;
    }

    async setInviteCodeHash(pharmacyId: number, hash: string): Promise<void> {
        await connection(this.tableName)
            .where({ id: pharmacyId })
            .update({ invite_code_hash: hash });
    }
}
