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
    mounth: number;
    inicialDay: number;
    daysOfWeek: IDayOfWeek[];
    endDay: number;
}

export interface CreateWeeklyScheduleData {
    mounth: number;
    inicialDay: number;
    daysOfWeek: IDayOfWeek[];
}

export class WeeklySchedule implements IWeeklySchedule {
    constructor(
        public readonly id: number,
        public mounth: number,
        public inicialDay: number,
        public daysOfWeek: IDayOfWeek[],
        public endDay: number = inicialDay + 6,
    ) {}
}
