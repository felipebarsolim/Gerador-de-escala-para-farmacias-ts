import { Task } from "./Task.js";

export interface IServices {
    id: number;
    employeeId: string;
    hour: number;
    task: Task;
}

export interface IServiceSchedule {
    readonly id: number;
    day: number;
    service: IServices[];
}

export class ServiceSchedule implements IServiceSchedule {
    constructor(
        public readonly id: number,
        public day: number,
        public service: IServices[],
    ) {}
}
