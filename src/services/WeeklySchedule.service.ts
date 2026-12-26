import type { CreateWeeklyScheduleData } from "../entities/WeeklySchedule.js";
import { WeeklyScheduleRepository } from "../repositories/WeeklySchedule.repository.js";
import { ApiError } from "../utils/APIerror.js";
import { WeeklySchedule } from "../entities/WeeklySchedule.js";

export class WeeklyScheduleService {
    constructor(
        private readonly weeklyScheduleRepository: WeeklyScheduleRepository,
    ) {}
    async getAllData(pharmacyId: number): Promise<WeeklySchedule[]> {
        return await this.weeklyScheduleRepository.getAllData(pharmacyId);
    }
    async create(
        pharmacyId: number,
        data: CreateWeeklyScheduleData[],
    ): Promise<WeeklySchedule[]> {
        return await this.weeklyScheduleRepository.create(pharmacyId, data);
    }
    async findById(pharmacyId: number, id: number): Promise<WeeklySchedule> {
        if (!Number.isSafeInteger(id) || id <= 0)
            throw new ApiError("Invalid Id", "ValidationError", 400);

        const weeklySchedule = await this.weeklyScheduleRepository.findById(
            pharmacyId,
            id,
        );
        if (!weeklySchedule)
            throw new ApiError("Weekly schedule not found", "NotFound", 404);
        return weeklySchedule;
    }
    async delete(pharmacyId: number, id: number): Promise<void> {
        if (id < 0 || !Number.isSafeInteger(id))
            throw new ApiError("Invalid Id", "ValidationError", 400);
        const affectedLines = await this.weeklyScheduleRepository.delete(
            pharmacyId,
            id,
        );
        if (affectedLines <= 0)
            throw new ApiError("Id not found", "NotFound", 404);
        return;
    }
}
