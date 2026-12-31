import type { FormEvent } from "react";

export interface TimeSlot {
    id: number;
    hour: number;
    employeeId: string[];
}

export interface DayOfWeek {
    id: number;
    dayOfWeek: number;
    timeSlot: TimeSlot[];
}

export interface WeeklySchedule {
    id: number;
    year: number;
    month: number;
    startDay: number;
    daysOfWeek: DayOfWeek[];
    endDay: number;
    endMonth: number;
    endYear: number;
}

export interface CreateWeeklyScheduleDTO {
    year: number;
    month: number;
    startDay: number;
    daysOfWeek: DayOfWeek[];
}

export interface Employee {
    id: string;
    name: string;
    role: string;
}

export interface EmployeeField {
    id: number;
    employeeName: string;
    entry: number;
}

export interface DayOfWeekField {
    id: number;
    dayOfWeek: number;
    employees: EmployeeField[];
}

export type LoadState = "loading" | "ready" | "error";

export interface WeeklyScheduleFormController {
    year: number;
    month: number;
    startDay: number;
    employees: Employee[];
    fieldsDaysOfWeek: DayOfWeekField[];
    formError: string | null;
    saving: boolean;
    onYearChange(year: number): void;
    onMonthChange(month: number): void;
    onStartDayChange(startDay: number): void;
    onDayOfWeekChange(dayId: number, dayOfWeek: number): void;
    onEmployeeNameChange(
        dayId: number,
        employeeFieldId: number,
        employeeName: string,
    ): void;
    onEmployeeEntryChange(
        dayId: number,
        employeeFieldId: number,
        entry: number,
    ): void;
    onAddDay(): void;
    onDeleteDay(dayId: number): void;
    onAddEmployee(dayId: number): void;
    onDeleteEmployee(dayId: number, employeeFieldId: number): void;
    onSubmit(event: FormEvent<HTMLFormElement>): void | Promise<void>;
}
