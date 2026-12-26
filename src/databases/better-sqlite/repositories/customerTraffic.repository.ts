import { CustomerTraffic } from "../../../entities/CustomerTraffic.js";
import type {
    CustomerTrafficRepository,
    CustomerTrafficDTO,
    finalDayDTO,
    startDayDTO,
    UpdateCustomerTrafficDTO,
} from "../../../repositories/CustomerTrafficRepository.js";
import connection from "../connection.js";

interface CustomerTrafficRow {
    id: number;
    day_of_week: number;
    hour: number;
    customer_volume: number;
    pharmacy_id: number;
}

export class KnexCustomertrafficRepository implements CustomerTrafficRepository {
    private readonly tableName: string = "customer_traffic";
    private toDomain(row: CustomerTrafficRow): CustomerTraffic {
        return new CustomerTraffic(
            row.id,
            row.day_of_week,
            row.hour,
            row.customer_volume,
        );
    }

    async create(
        pharmacyId: number,
        data: CustomerTrafficDTO[],
    ): Promise<CustomerTraffic[]> {
        const rows = await connection<CustomerTrafficRow>(this.tableName)
            .insert(
                data.map((item) => ({
                    day_of_week: item.dayOfWeek,
                    hour: item.hour,
                    customer_volume: item.customerVolume,
                    pharmacy_id: pharmacyId,
                })),
            )
            .returning("*");
        return rows.map((row) => this.toDomain(row));
    }

    async findAll(pharmacyId: number): Promise<CustomerTraffic[]> {
        const rows = await connection<CustomerTrafficRow>(this.tableName)
            .where({ pharmacy_id: pharmacyId })
            .select("*");
        return rows.map((row) => this.toDomain(row));
    }

    async findByHour(
        pharmacyId: number,
        hour: number,
    ): Promise<CustomerTraffic[]> {
        const rows = await connection<CustomerTrafficRow>(this.tableName)
            .where({ hour, pharmacy_id: pharmacyId })
            .orderBy("day_of_week", "asc");

        return rows.map((row) => this.toDomain(row));
    }

    async findById(
        pharmacyId: number,
        id: number,
    ): Promise<CustomerTraffic | null> {
        const row = await connection<CustomerTrafficRow>(this.tableName)
            .where({ id, pharmacy_id: pharmacyId })
            .first();
        return row ? this.toDomain(row) : null;
    }

    async delete(pharmacyId: number, id: number): Promise<number> {
        return await connection(this.tableName)
            .where({ id, pharmacy_id: pharmacyId })
            .del();
    }

    async update(
        pharmacyId: number,
        id: number,
        data: UpdateCustomerTrafficDTO,
    ): Promise<CustomerTraffic | null> {
        const columns: Record<string, unknown> = {};
        if (data.customerVolume !== undefined)
            columns.customer_volume = data.customerVolume;
        const affected = await connection<CustomerTrafficRow>(this.tableName)
            .where({ id, pharmacy_id: pharmacyId })
            .update(columns);
        if (affected <= 0) return null;
        return this.findById(pharmacyId, id);
    }

    async findBetweenDates(
        pharmacyId: number,
        startDay: startDayDTO,
        finalDay: finalDayDTO,
    ): Promise<CustomerTraffic[] | null> {
        const rows = await connection<CustomerTrafficRow>(this.tableName)
            .where({ pharmacy_id: pharmacyId })
            .whereBetween("day_of_week", [startDay, finalDay]);
        if (rows.length === 0) return null;
        return rows.map((row) => this.toDomain(row));
    }
}
