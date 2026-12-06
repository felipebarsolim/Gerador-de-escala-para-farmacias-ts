export interface IWeeklySchedule {
    readonly id: string;
    mounth: number;
    inicialDay: number;
    dayOfWeek: any;
    endDay: number;
}

export class WeeklySchedule implements IWeeklySchedule {
    constructor(
        public readonly id: string,
        public mounth: number,
        public inicialDay: number,
        public dayOfWeek: any,
        public endDay: number,
    ) {}
}
