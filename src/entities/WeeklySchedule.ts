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
    month: number;
    startDay: number;
    daysOfWeek: IDayOfWeek[];
    endDay: number;
}

export interface CreateWeeklyScheduleData {
    month: number;
    startDay: number;
    daysOfWeek: IDayOfWeek[];
}

export class WeeklySchedule implements IWeeklySchedule {
    constructor(
        public readonly id: number,
        public month: number,
        public startDay: number,
        public daysOfWeek: IDayOfWeek[],
        public endDay: number = startDay + 6,
    ) {}
}
