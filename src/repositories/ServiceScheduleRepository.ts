import { ServiceSchedule } from "../entities/ServiceSchedule.js";
import { finalDayDTO, startDayDTO } from "./CustomerTrafficRepository.js";

export interface CreateServiceScheduleDTO {
    startDay: startDayDTO;
    finalDay: finalDayDTO;
    nss: number;
}

export interface ServiceScheduleRepository {
    getAllData(pharmacyId: number): Promise<ServiceSchedule[]>;
    getByDate(pharmacyId: number, day: number): Promise<ServiceSchedule>;
    getById(pharmacyId: number, id: number): Promise<ServiceSchedule>;
    save(
        pharmacyId: number,
        serviceSchedule: ServiceSchedule[],
        startDay: number,
        finalDay: number,
    ): Promise<ServiceSchedule[]>;
    delete(pharmacyId: number, id: number): Promise<number>;
    deleteByDay(pharmacyId: number, day: number): Promise<number>;
}
