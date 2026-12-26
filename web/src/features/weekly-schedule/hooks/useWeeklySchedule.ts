import { useEffect, useState } from "react";
import { api } from "../../../shared/api";
import { createWeeklyScheduleDTO } from "../utils/createWeeklyScheduleDTO";
import type {
    CreateWeeklyScheduleDTO,
    DayOfWeekField,
    Employee,
    WeeklySchedule,
} from "../types";

function fetchWeeklyScheduleData() {
    return Promise.all([
        api<WeeklySchedule[]>("/api/weekly-schedule"),
        api<Employee[]>("/api/employees"),
    ]);
}

export function useWeeklySchedule() {
    const INICIAL_POSITION = {
        id: 1,
        dayOfWeek: 0,
        employees: [{ id: 2, employeeName: "", entry: 7 }],
    };
    const [weeklySchedules, setWeeklySchedules] = useState<WeeklySchedule[]>(
        [],
    );
    const [employees, setEmployees] = useState<Employee[]>([]);
    const [loadState, setLoadState] = useState<"loading" | "ready" | "error">(
        "loading",
    );

    const [month, setMonth] = useState(0);
    const [startDay, setStartDay] = useState(0);
    const [fieldsDaysOfWeek, setFieldsDayOfWeek] = useState<DayOfWeekField[]>([
        INICIAL_POSITION,
    ]);
    const [nextFieldId, setNextFieldId] = useState(3);
    const [formError, setFormError] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        let isCurrent = true;

        fetchWeeklyScheduleData()
            .then(([scheduleData, employeeData]) => {
                if (!isCurrent) return;
                setWeeklySchedules(scheduleData);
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

    async function loadWeeklySchedule() {
        try {
            const [scheduleData, employeeData] =
                await fetchWeeklyScheduleData();
            setWeeklySchedules(scheduleData);
            setEmployees(employeeData);
            setLoadState("ready");
        } catch {
            setLoadState("error");
        }
    }

    function onAddDay() {
        setFieldsDayOfWeek((current) => [
            ...current,
            {
                id: nextFieldId,
                dayOfWeek: 0,
                employees: [
                    {
                        id: nextFieldId + 1,
                        employeeName: "",
                        entry: 7,
                    },
                ],
            },
        ]);
        setNextFieldId((id) => id + 2);
    }

    function onAddEmployee(dayId: number) {
        setFieldsDayOfWeek((current) =>
            current.map((day) =>
                day.id === dayId
                    ? {
                          ...day,
                          employees: [
                              ...day.employees,
                              {
                                  id: nextFieldId,
                                  employeeName: "",
                                  entry: 7,
                              },
                          ],
                      }
                    : day,
            ),
        );
        setNextFieldId((id) => id + 1);
    }

    function onDeleteDay(dayId: number) {
        setFieldsDayOfWeek((current) =>
            current.filter((day) => day.id !== dayId),
        );
    }

    function onDeleteEmployee(dayId: number, employeeFieldId: number) {
        setFieldsDayOfWeek((current) =>
            current.map((day) =>
                day.id === dayId
                    ? {
                          ...day,
                          employees: day.employees.filter(
                              (employee) => employee.id !== employeeFieldId,
                          ),
                      }
                    : day,
            ),
        );
    }

    function onDayOfWeekChange(dayId: number, dayOfWeek: number) {
        setFieldsDayOfWeek((current) =>
            current.map((day) =>
                day.id === dayId ? { ...day, dayOfWeek } : day,
            ),
        );
    }

    function onEmployeeNameChange(
        dayId: number,
        employeeFieldId: number,
        employeeName: string,
    ) {
        setFieldsDayOfWeek((current) =>
            current.map((day) =>
                day.id === dayId
                    ? {
                          ...day,
                          employees: day.employees.map((employee) =>
                              employee.id === employeeFieldId
                                  ? { ...employee, employeeName }
                                  : employee,
                          ),
                      }
                    : day,
            ),
        );
    }

    function onEmployeeEntryChange(
        dayId: number,
        employeeFieldId: number,
        entry: number,
    ) {
        setFieldsDayOfWeek((current) =>
            current.map((day) =>
                day.id === dayId
                    ? {
                          ...day,
                          employees: day.employees.map((employee) =>
                              employee.id === employeeFieldId
                                  ? { ...employee, entry }
                                  : employee,
                          ),
                      }
                    : day,
            ),
        );
    }

    async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setFormError(null);
        if (
            !Number.isInteger(startDay) ||
            startDay < 1 ||
            startDay > 31 ||
            fieldsDaysOfWeek.length === 0 ||
            fieldsDaysOfWeek.some(
                (day) =>
                    day.employees.length === 0 ||
                    day.employees.some(
                        (employee) =>
                            employee.employeeName.trim() === "" ||
                            !Number.isInteger(employee.entry) ||
                            employee.entry < 7 ||
                            employee.entry + 10 > 24,
                    ),
            )
        ) {
            setFormError(
                "Informe o dia inicial, os nomes dos funcionários e horários de entrada válidos (7h a 14h)",
            );
            return;
        }

        let payload: CreateWeeklyScheduleDTO[];
        try {
            payload = createWeeklyScheduleDTO(
                month,
                startDay,
                fieldsDaysOfWeek,
                employees,
            );
            setFieldsDayOfWeek([INICIAL_POSITION]);
            setNextFieldId(3);
        } catch (error) {
            setFormError(
                error instanceof Error
                    ? error.message
                    : "Não foi possível identificar os funcionários informados.",
            );
            return;
        }

        setSaving(true);
        try {
            await api("/api/weekly-schedule", {
                method: "POST",
                body: JSON.stringify(payload),
            });
            setMonth(0);
            setStartDay(0);
            await loadWeeklySchedule();
        } catch {
            setFormError(
                "Não foi possível gerar a escala de funcionários. Verifique os dados",
            );
        } finally {
            setSaving(false);
        }
    }

    return {
        weeklySchedules,
        employees,
        loadState,
        month,
        startDay,
        fieldsDaysOfWeek,
        formError,
        saving,
        onMonthChange: setMonth,
        onStartDayChange: setStartDay,
        onDayOfWeekChange,
        onEmployeeNameChange,
        onEmployeeEntryChange,
        onAddDay,
        onDeleteDay,
        onAddEmployee,
        onDeleteEmployee,
        onSubmit,
    };
}
