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
                        <section key={schedule.id}>
                            <h3>
                                {DAY_LABEL[schedule.day] ??
                                    `Dia ${schedule.day}`}
                            </h3>
                            <table>
                                <thead>
                                    <tr>
                                        <th>Hora</th>
                                        <th>Serviços</th>
                                        <th>Funcionários</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {hours.map(([hour, services]) => (
                                        <tr key={hour}>
                                            <td>
                                                {String(hour).padStart(2, "0")}
                                                :00
                                            </td>
                                            <td>
                                                <ul>
                                                    {services.map((service) => (
                                                        <li
                                                            key={`${service.id}-${service.employeeId}`}
                                                        >
                                                            {service.task.name}{" "}
                                                            (
                                                            {
                                                                service.task
                                                                    .category
                                                            }
                                                            )
                                                        </li>
                                                    ))}
                                                </ul>
                                            </td>
                                            <td>
                                                <ul>
                                                    {services.map((service) => (
                                                        <li
                                                            key={`${service.id}-${service.employeeId}`}
                                                        >
                                                            {getEmployeeName(
                                                                service.employeeId,
                                                                employees,
                                                            )}
                                                        </li>
                                                    ))}
                                                </ul>
                                            </td>
                                        </tr>
                                    ))}
                                    {hours.length === 0 && (
                                        <tr>
                                            <td colSpan={3}>
                                                Nenhum serviço escalado entre 7h
                                                e 23h.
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
