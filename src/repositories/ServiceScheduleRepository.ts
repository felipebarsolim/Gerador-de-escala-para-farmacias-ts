import { ServiceSchedule } from "../entities/ServiceSchedule.js";
import { finalDayDTO, inicialDayDTO } from "./CustomerTrafficRepository.js";

export interface CreateServiceScheduleDTO {
    incialDay: inicialDayDTO;
    finalDay: finalDayDTO;
    nss: number;
}

export interface ServiceScheduleRepository {
    getAllData(): Promise<ServiceSchedule[]>;
    getByDate(day: number): Promise<ServiceSchedule>;
    getById(id: number): Promise<ServiceSchedule>;
    save(
        serviceSchedule: ServiceSchedule[],
        inicialDay: number,
        finalDay: number,
    ): Promise<ServiceSchedule[]>;
    delete(id: number): Promise<number>;
    deleteByDay(day: number): Promise<number>;
}
