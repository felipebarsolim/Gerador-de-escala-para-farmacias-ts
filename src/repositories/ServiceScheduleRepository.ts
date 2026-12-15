import { ServiceSchedule } from "../entities/ServiceSchedule.js";
import { finalDayDTO, startDayDTO } from "./CustomerTrafficRepository.js";

export interface CreateServiceScheduleDTO {
    startDay: startDayDTO;
    finalDay: finalDayDTO;
    nss: number;
}

export interface ServiceScheduleRepository {
    getAllData(): Promise<ServiceSchedule[]>;
    getByDate(day: number): Promise<ServiceSchedule>;
    getById(id: number): Promise<ServiceSchedule>;
    save(
        serviceSchedule: ServiceSchedule[],
        startDay: number,
        finalDay: number,
    ): Promise<ServiceSchedule[]>;
    delete(id: number): Promise<number>;
    deleteByDay(day: number): Promise<number>;
}
