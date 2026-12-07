import { CustomerTraffic } from "../entities/CustomerTraffic.js";

export type inicialDayDTO = 0 | 1 | 2 | 3 | 4 | 5 | 6;
export type finalDayDTO = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export interface CustomerTrafficDTO {
    dayOfWeek: inicialDayDTO;
    hour: number;
    customerVolume: number;
}

export interface CustomerTrafficRepository {
    create(data: CustomerTrafficDTO[]): Promise<CustomerTraffic[]>;
    delete(id: number): Promise<number>;
    // update(id: number): Promise<CustomerTraffic | null>;
    findAll(): Promise<CustomerTraffic[]>;
    findById(id: number): Promise<CustomerTraffic | null>;
    findBetweenDates(
        inicialDay: inicialDayDTO,
        finalDay: finalDayDTO,
    ): Promise<CustomerTraffic[] | null>;
    findByHour(hour: number): Promise<CustomerTraffic[]>;
}
