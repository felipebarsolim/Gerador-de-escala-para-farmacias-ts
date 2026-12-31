import { DAY_LABEL } from "../constants";
import type {
    Employee,
    LoadState,
    ScheduledService,
    ServiceSchedule,
} from "../types";

interface ServiceScheduleListProps {
    loadState: LoadState;
    schedules: ServiceSchedule[];
    employees: Employee[];
}

function getEmployeeName(employeeId: string, employees: Employee[]): string {
    return (
        employees.find((employee) => employee.id === employeeId)?.name ??
        employeeId
    );
}

function getServicesByHour(service: ScheduledService[]) {
    const servicesByHour = new Map<number, ScheduledService[]>();
    for (const scheduledService of service) {
        if (scheduledService.hour < 7 || scheduledService.hour > 23) {
            continue;
        }

        const services = servicesByHour.get(scheduledService.hour) ?? [];
        services.push(scheduledService);
        servicesByHour.set(scheduledService.hour, services);
    }

    return [...servicesByHour.entries()].sort(
        ([firstHour], [secondHour]) => firstHour - secondHour,
    );
}

export function ServiceScheduleList({
    loadState,
    schedules,
    employees,
}: ServiceScheduleListProps) {
    const orderedSchedules = [...schedules].sort(
        (first, second) => first.day - second.day,
    );

    return (
        <>
            {loadState === "loading" && <p>Carregando...</p>}
            {loadState === "error" && (
                <p>Erro ao carregar escala de serviços</p>
            )}
            {loadState === "ready" && schedules.length === 0 && (
                <p>Nenhuma escala de serviços criada ainda.</p>
            )}
            {loadState === "ready" &&
                orderedSchedules.map((schedule) => {
                    const hours = getServicesByHour(schedule.service);
                    return (
                        <section
                            key={schedule.id}
                            className="mb-4 rounded-card border border-border bg-surface p-4 shadow-sm"
                        >
                            <h3 className="text-base font-bold text-text">
                                {DAY_LABEL[schedule.day] ??
                                    `Dia ${schedule.day}`}
                            </h3>
                            <div className="mt-3 flex flex-col gap-3">
                                {hours.map(([hour, services]) => (
                                    <article
                                        key={hour}
                                        className="rounded-card border border-border bg-background p-3"
                                    >
                                        <p className="text-xs text-muted">
                                            {String(hour).padStart(2, "0")}:00
                                        </p>
                                        {services.map((service) => (
                                            <div
                                                key={`${service.id}-${service.employeeId}`}
                                                className="mt-2"
                                            >
                                                <p className="font-semibold text-text">
                                                    {service.task.name} (
                                                    {service.task.category})
                                                </p>
                                                <p className="text-sm text-muted">
                                                    {getEmployeeName(
                                                        service.employeeId,
                                                        employees,
                                                    )}
                                                </p>
                                            </div>
                                        ))}
                                    </article>
                                ))}
                                {hours.length === 0 && (
                                    <p className="text-sm text-muted">
                                        Nenhum serviço escalado entre 7h e 23h.
                                    </p>
                                )}
                            </div>
                        </section>
                    );
                })}
        </>
    );
}
