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
    create(
        pharmacyId: number,
        data: CustomerTrafficDTO[],
    ): Promise<CustomerTraffic[]>;
    delete(pharmacyId: number, id: number): Promise<number>;
    update(
        pharmacyId: number,
        id: number,
        data: UpdateCustomerTrafficDTO,
    ): Promise<CustomerTraffic | null>;
    findAll(pharmacyId: number): Promise<CustomerTraffic[]>;
    findById(pharmacyId: number, id: number): Promise<CustomerTraffic | null>;
    findBetweenDates(
        pharmacyId: number,
        startDay: startDayDTO,
        finalDay: finalDayDTO,
    ): Promise<CustomerTraffic[] | null>;
    findByHour(pharmacyId: number, hour: number): Promise<CustomerTraffic[]>;
}
