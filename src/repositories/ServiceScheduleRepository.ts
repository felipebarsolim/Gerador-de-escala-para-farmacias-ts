import { ServiceSchedule } from "../entities/ServiceSchedule.js";

export interface ServiceScheduleRepository {
    getAllData(): Promise<ServiceSchedule[]>;
    getByDate(mounth: number, day: number): Promise<ServiceSchedule | null>;
    getById(id: number): Promise<ServiceSchedule>;
    save(serviceSchedule: ServiceSchedule[]): Promise<ServiceSchedule[]>;
    delete(id: number): Promise<number>;
}
