export interface IServices {}

export interface IServiceSchedule {
    readonly id: string;
    day: number;
    service: IServices[];
}

export class ServiceSchedule implements IServiceSchedule {
    constructor(
        public readonly id: string,
        public day: number,
        public service: IServices[],
    ) {}
}
