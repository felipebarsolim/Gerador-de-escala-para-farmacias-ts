import { getWeeklyScheduleDateRange } from "../utils/weeklyScheduleDateRange.js";

export interface ITimeSlot {
    id: number;
    hour: number;
    employeeId: string[];
}

export interface IDayOfWeek {
    id: number;
    dayOfWeek: number;
    timeSlot: ITimeSlot[];
}

export interface IWeeklySchedule {
    readonly id: number;
    year: number;
    month: number;
    startDay: number;
    daysOfWeek: IDayOfWeek[];
    endDay: number;
    endMonth: number;
    endYear: number;
}

export interface CreateWeeklyScheduleData {
    year: number;
    month: number;
    startDay: number;
    daysOfWeek: IDayOfWeek[];
}

export class WeeklySchedule implements IWeeklySchedule {
    public endDay: number;
    public endMonth: number;
    public endYear: number;

    constructor(
        public readonly id: number,
        public year: number,
        public month: number,
        public startDay: number,
        public daysOfWeek: IDayOfWeek[],
    ) {
        const { endDate } = getWeeklyScheduleDateRange(
            year,
            month,
            startDay,
        );
        this.endDay = endDate.getUTCDate();
        this.endMonth = endDate.getUTCMonth() + 1;
        this.endYear = endDate.getUTCFullYear();
    }
}
