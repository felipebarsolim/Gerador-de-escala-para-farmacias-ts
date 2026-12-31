import { useEffect, useState } from "react";
import { api } from "../../../shared/api";
import type { Employee, LoadState, ServiceSchedule } from "../types";
import { createServiceScheduleSchema } from "../utils/createServiceScheduleSchema";

function fetchServiceScheduleData() {
    return Promise.all([
        api<ServiceSchedule[]>("/api/service-schedule"),
        api<Employee[]>("/api/employees"),
    ]);
}

export type FieldError = Partial<Record<"finalDay", string>>;

export function useServiceSchedule(onSuccess?: () => void) {
    const [serviceSchedules, setServiceSchedules] = useState<ServiceSchedule[]>(
        [],
    );
    const [employees, setEmployees] = useState<Employee[]>([]);
    const [loadState, setLoadState] = useState<LoadState>("loading");
    const [startDay, setStartDay] = useState(0);
    const [finalDay, setFinalDay] = useState(6);
    const [formError, setFormError] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);
    const [fieldError, setFieldError] = useState<FieldError>({});

    useEffect(() => {
        let isCurrent = true;

        fetchServiceScheduleData()
            .then(([scheduleData, employeeData]) => {
                if (!isCurrent) return;
                setServiceSchedules(scheduleData);
                setEmployees(employeeData);
                setLoadState("ready");
            })
            .catch(() => {
                if (isCurrent) setLoadState("error");
            });

        return () => {
            isCurrent = false;
        };
    }, []);

    async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setFormError(null);

        const result = createServiceScheduleSchema.safeParse({
            startDay,
            finalDay,
        });
        if (!result.success) {
            const error: FieldError = {};
            for (const issue of result.error.issues) {
                const field = issue.path[0] as keyof FieldError;
                error[field] ??= issue.message;
            }
            setFieldError(error);
            return;
        }
        setFieldError({});
        setSaving(true);
        try {
            const schedules = await api<ServiceSchedule[]>(
                "/api/service-schedule",
                {
                    method: "POST",
                    body: JSON.stringify(result.data),
                },
            );
            setServiceSchedules(schedules);
            setLoadState("ready");
            onSuccess?.();
        } catch {
            setFormError(
                "Não foi possível gerar a escala de serviços. Verifique funcionários, tarefas e horários.",
            );
        } finally {
            setSaving(false);
        }
    }

    return {
        serviceSchedules,
        employees,
        loadState,
        startDay,
        finalDay,
        formError,
        saving,
        fieldError,
        onStartDayChange: setStartDay,
        onFinalDayChange: setFinalDay,
        onSubmit,
    };
}
