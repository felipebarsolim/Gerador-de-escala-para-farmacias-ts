import type { FormEvent } from "react";
import type { FieldError } from "./hooks/useServiceSchedule";
import type { AuthUser } from "../auth/types";

export interface ScheduledTask {
    id: number;
    name: string;
    category: string;
    requiredRole: string[];
}

export interface ScheduledService {
    id: number;
    employeeId: string;
    hour: number;
    task: ScheduledTask;
}

export interface ServiceSchedule {
    id: number;
    day: number;
    service: ScheduledService[];
}

export interface Employee {
    id: string;
    name: string;
    role: string;
}

export type LoadState = "loading" | "ready" | "error";

export interface ServiceScheduleFormController {
    startDay: number;
    finalDay: number;
    saving: boolean;
    formError: string | null;
    fieldError: FieldError;
    onStartDayChange(day: number): void;
    onFinalDayChange(day: number): void;
    onSubmit(event: FormEvent<HTMLFormElement>): void | Promise<void>;
}

export interface ServiceSchedulePageProps {
    user: AuthUser;
}
