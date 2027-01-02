export interface IDailySchedule {
    day: number;
    entry: number;
    exit: number;
}

export interface IEmployee {
    readonly id: string;
    name: string;
    role: string;
    weeklySchedule: IDailySchedule[];
    isWorking: boolean;

    /**
     * Verify if employee is in work time
     * @param currentTime
     */
    isAvailableAt(currentTime: Date): boolean;

    /**
     * Verify if employee's role can perform the task
     * @param requiredRoles
     */
    canPerformRole(requiredRoles: string[]): boolean;

    getExitHour(day: number): number | null;
}

export class Employee implements IEmployee {
    constructor(
        public readonly id: string,
        public name: string,
        public role: string,
        public weeklySchedule: IDailySchedule[] = [],
        public isWorking: boolean = false,
    ) {}

    isAvailableAt(currentTime: Date): boolean {
        if (Number.isNaN(currentTime.getTime())) return false;

        const dayOfWeek: number = currentTime.getDay();
        const time: number =
            currentTime.getHours() +
            currentTime.getMinutes() / 60 +
            currentTime.getSeconds() / 3600 +
            currentTime.getMilliseconds() / 3_600_000;

        return this.weeklySchedule.some(
            (schedule) =>
                schedule.day === dayOfWeek &&
                time >= schedule.entry &&
                time < schedule.exit,
        );
    }

    canPerformRole(requiredRoles: string[]): boolean {
        return requiredRoles.includes(this.role) || this.role === "manager";
    }

    getExitHour(day: number): number | null {
        let exit;
        for (const dayOfWeek of this.weeklySchedule) {
            if (dayOfWeek.day === day) exit = dayOfWeek.exit;
        }

        if (!exit) return null;
        return exit;
    }
}
