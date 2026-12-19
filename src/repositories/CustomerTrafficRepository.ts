import { CustomerTraffic } from "../entities/CustomerTraffic.js";

export type startDayDTO = 0 | 1 | 2 | 3 | 4 | 5 | 6;
export type finalDayDTO = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export interface CustomerTrafficDTO {
    dayOfWeek: startDayDTO;
    hour: number;
    customerVolume: number;
}
export interface UpdateCustomerTrafficDTO {
    customerVolume: number;
}

export interface CustomerTrafficRepository {
    create(data: CustomerTrafficDTO[]): Promise<CustomerTraffic[]>;
    delete(id: number): Promise<number>;
    update(
        id: number,
        data: UpdateCustomerTrafficDTO,
    ): Promise<CustomerTraffic | null>;
    findAll(): Promise<CustomerTraffic[]>;
    findById(id: number): Promise<CustomerTraffic | null>;
    findBetweenDates(
        startDay: startDayDTO,
        finalDay: finalDayDTO,
    ): Promise<CustomerTraffic[] | null>;
    findByHour(hour: number): Promise<CustomerTraffic[]>;
}
