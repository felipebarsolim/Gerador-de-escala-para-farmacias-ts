import { DAY_LABEL, MONTH_LABEL } from "../constants";
import type { Employee, LoadState, TimeSlot, WeeklySchedule } from "../types";

interface WeeklyScheduleListProps {
    loadState: LoadState;
    schedules: WeeklySchedule[];
    employees: Employee[];
}

interface ScheduleRow {
    dayId: number;
    dayLabel: string;
    hour: number;
    employeeNames: string[];
}

function getEmployeesStartingAtEachHour(timeSlots: TimeSlot[]) {
    const employeesByHour = new Map<number, Set<string>>();

    for (const { hour, employeeId } of timeSlots) {
        let employees = employeesByHour.get(hour);
        if (!employees) {
            employees = new Set<string>();
            employeesByHour.set(hour, employees);
        }
        for (const id of employeeId) {
            employees.add(id);
        }
    }

    const rows: Array<{ hour: number; employeeIds: string[] }> = [];
    let previousHour: number | undefined;
    let previousEmployees = new Set<string>();

    for (const [hour, currentEmployees] of [...employeesByHour.entries()].sort(
        ([firstHour], [secondHour]) => firstHour - secondHour,
    )) {
        const employeesInPreviousHour =
            previousHour !== undefined && hour === previousHour + 1
                ? previousEmployees
                : new Set<string>();
        const employeesStartingNow = [...currentEmployees].filter(
            (id) => !employeesInPreviousHour.has(id),
        );

        if (employeesStartingNow.length > 0) {
            rows.push({ hour, employeeIds: employeesStartingNow });
        }

        previousHour = hour;
        previousEmployees = currentEmployees;
    }

    return rows;
}

export function WeeklyScheduleList({
    loadState,
    schedules,
    employees,
}: WeeklyScheduleListProps) {
    const orderedSchedules = [...schedules].sort(
        (first, second) =>
            first.month - second.month || first.startDay - second.startDay,
    );

    return (
        <>
            {loadState === "loading" && <p>Carregando...</p>}
            {loadState === "error" && <p>Erro ao carregar escala semanal</p>}
            {loadState === "ready" && schedules.length === 0 && (
                <p>Nenhuma escala criada ainda.</p>
            )}
            {loadState === "ready" &&
                orderedSchedules.map((schedule, index) => {
                    const rows: ScheduleRow[] = schedule.daysOfWeek.flatMap(
                        (day) =>
                            getEmployeesStartingAtEachHour(day.timeSlot).map(
                                ({ hour, employeeIds }) => ({
                                    dayId: day.id,
                                    dayLabel:
                                        DAY_LABEL[day.dayOfWeek] ??
                                        `Dia ${day.dayOfWeek}`,
                                    hour,
                                    employeeNames: employeeIds.map(
                                        (id) =>
                                            employees.find(
                                                (employee) =>
                                                    employee.id === id,
                                            )?.name ?? id,
                                    ),
                                }),
                            ),
                    );

                    return (
                        <section key={schedule.id}>
                            <h3>
                                Semana {index + 1} —{" "}
                                {MONTH_LABEL[schedule.month - 1]}{" "}
                                {schedule.startDay}–{schedule.endDay}
                            </h3>
                            <table>
                                <thead>
                                    <tr>
                                        <th>Dia</th>
                                        <th>Hora</th>
                                        <th>Funcionários</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {rows.map((row) => (
                                        <tr key={`${row.dayId}-${row.hour}`}>
                                            <td>{row.dayLabel}</td>
                                            <td>
                                                {String(row.hour).padStart(
                                                    2,
                                                    "0",
                                                )}
                                                :00
                                            </td>
                                            <td>
                                                {row.employeeNames.join(", ")}
                                            </td>
                                        </tr>
                                    ))}
                                    {rows.length === 0 && (
                                        <tr>
                                            <td colSpan={3}>
                                                Nenhum horário disponível.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </section>
                    );
                })}
        </>
    );
}
