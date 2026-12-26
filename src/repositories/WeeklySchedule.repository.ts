import type {
    CreateWeeklyScheduleData,
    WeeklySchedule,
} from "../entities/WeeklySchedule.js";

export interface WeeklyScheduleRepository {
    getAllData(pharmacyId: number): Promise<WeeklySchedule[]>;
    create(
        pharmacyId: number,
        data: CreateWeeklyScheduleData[],
    ): Promise<WeeklySchedule[]>;
    delete(pharmacyId: number, id: number): Promise<number>;
    findById(pharmacyId: number, id: number): Promise<WeeklySchedule | null>;
}
