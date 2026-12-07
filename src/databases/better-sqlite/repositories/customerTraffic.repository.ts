import { CustomerTraffic } from "../../../entities/CustomerTraffic.js";
import type {
    CustomerTrafficRepository,
    CustomerTrafficDTO,
    finalDayDTO,
    inicialDayDTO,
} from "../../../repositories/CustomerTrafficRepository.js";
import connection from "../connection.js";

interface CustomerTrafficRow {
    id: number;
    day_of_week: number;
    hour: number;
    customer_volume: number;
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

    async create(data: CustomerTrafficDTO[]): Promise<CustomerTraffic[]> {
        const rows = await connection<CustomerTrafficRow>(this.tableName)
            .insert(
                data.map((item) => ({
                    day_of_week: item.dayOfWeek,
                    hour: item.hour,
                    customer_volume: item.customerVolume,
                })),
            )
            .returning("*");
        return rows.map((row) => this.toDomain(row));
    }

    async findAll(): Promise<CustomerTraffic[]> {
        const rows = await connection<CustomerTrafficRow>(
            this.tableName,
        ).select("*");
        return rows.map((row) => this.toDomain(row));
    }

    async findByHour(hour: number): Promise<CustomerTraffic[]> {
        const rows = await connection<CustomerTrafficRow>(this.tableName)
            .where("hour", hour)
            .orderBy("day_of_week", "asc");

        return rows.map((row) => this.toDomain(row));
    }

    async findById(id: number): Promise<CustomerTraffic | null> {
        const row = await connection<CustomerTrafficRow>(this.tableName)
            .where({ id })
            .first();
        return row ? this.toDomain(row) : null;
    }

    async delete(id: number): Promise<number> {
        return await connection(this.tableName).where({ id }).del();
    }

    // async update(id: number): Promise<CustomerTraffic | null> {

    // }

    async findBetweenDates(
        inicialDay: inicialDayDTO,
        finalDay: finalDayDTO,
    ): Promise<CustomerTraffic[] | null> {
        const rows = await connection<CustomerTrafficRow>(
            this.tableName,
        ).whereBetween("day_of_week", [inicialDay, finalDay]);
        if (rows.length === 0) return null;
        return rows.map((row) => this.toDomain(row));
    }
}
