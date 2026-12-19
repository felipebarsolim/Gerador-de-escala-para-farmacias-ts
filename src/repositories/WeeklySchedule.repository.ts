import type {
    CreateWeeklyScheduleData,
    WeeklySchedule,
} from "../entities/WeeklySchedule.js";

export interface WeeklyScheduleRepository {
    getAllData(): Promise<WeeklySchedule[]>;
    create(data: CreateWeeklyScheduleData[]): Promise<WeeklySchedule[]>;
    delete(id: number): Promise<number>;
    findById(id: number): Promise<WeeklySchedule | null>;
}
