import { DAY_LABEL, MONTH_LABEL } from "../constants";
import type {
    DayOfWeek,
    Employee,
    LoadState,
    TimeSlot,
    WeeklySchedule,
} from "../types";

interface WeeklyScheduleListProps {
    loadState: LoadState;
    schedules: WeeklySchedule[];
    employees: Employee[];
}

interface ScheduleRow {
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

function getDaysByWeek(daysOfWeek: DayOfWeek[]) {
    const daysByWeekday = new Map<number, TimeSlot[]>();
    for (const day of daysOfWeek) {
        const timeSlots = daysByWeekday.get(day.dayOfWeek) ?? [];
        timeSlots.push(...day.timeSlot);
        daysByWeekday.set(day.dayOfWeek, timeSlots);
    }

    return [...daysByWeekday.entries()].sort(
        ([firstDay], [secondDay]) => firstDay - secondDay,
    );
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
                orderedSchedules.map((schedule) => {
                    const days = getDaysByWeek(schedule.daysOfWeek);

                    return (
                        <section
                            key={schedule.id}
                            className="mb-4 rounded-card border border-border bg-surface p-4 shadow-sm"
                        >
                            <h3 className="mb-3 text-base font-bold text-text">
                                {schedule.startDay}/{schedule.month}/
                                {schedule.year} –{" "}
                                {String(schedule.endDay).padStart(2, "0")}/
                                {String(schedule.endMonth).padStart(2, "0")}/
                                {schedule.endYear}
                            </h3>
                            <div className="flex flex-col gap-3">
                                {days.map(([dayOfWeek, timeSlots]) => {
                                    const rows: ScheduleRow[] =
                                        getEmployeesStartingAtEachHour(
                                            timeSlots,
                                        ).map(({ hour, employeeIds }) => ({
                                            hour,
                                            employeeNames: employeeIds.map(
                                                (id) =>
                                                    employees.find(
                                                        (employee) =>
                                                            employee.id === id,
                                                    )?.name ?? id,
                                            ),
                                        }));

                                    return (
                                        <section
                                            key={dayOfWeek}
                                            className="rounded-card border border-border bg-background p-3"
                                        >
                                            <h4 className="mb-2 text-sm font-bold text-text">
                                                {DAY_LABEL[dayOfWeek] ??
                                                    `Dia ${dayOfWeek}`}
                                            </h4>
                                            {rows.length === 0 ? (
                                                <p className="text-sm text-muted">
                                                    Nenhum horário disponível.
                                                </p>
                                            ) : (
                                                <div className="flex flex-col gap-2">
                                                    <div className="flex justify-between px-1 text-xs font-semibold text-muted">
                                                        <span>Hora</span>
                                                        <span>
                                                            Funcionários
                                                        </span>
                                                    </div>
                                                    {rows.map((row) => (
                                                        <article
                                                            key={row.hour}
                                                            className="flex items-center justify-between gap-3 rounded-card border border-border bg-surface p-3 shadow-sm"
                                                        >
                                                            <span className="inline-flex min-w-16 justify-center rounded-lg border border-border bg-background px-3 py-2 font-semibold text-text">
                                                                {String(
                                                                    row.hour,
                                                                ).padStart(
                                                                    2,
                                                                    "0",
                                                                )}
                                                                :00
                                                            </span>
                                                            <div className="text-right text-sm text-text">
                                                                {row.employeeNames.map(
                                                                    (
                                                                        name,
                                                                        index,
                                                                    ) => (
                                                                        <span
                                                                            key={`${name}-${index}`}
                                                                            className="block"
                                                                        >
                                                                            {
                                                                                name
                                                                            }
                                                                        </span>
                                                                    ),
                                                                )}
                                                            </div>
                                                        </article>
                                                    ))}
                                                </div>
                                            )}
                                        </section>
                                    );
                                })}
                            </div>
                        </section>
                    );
                })}
        </>
    );
}
