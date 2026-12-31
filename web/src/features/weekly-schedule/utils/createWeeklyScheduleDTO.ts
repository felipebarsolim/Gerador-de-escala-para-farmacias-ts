import type { CreateWeeklyScheduleDTO, Employee, TimeSlot } from "../types";
import type { CreateWeeklyScheduleInput } from "../createWeeklyScheduleSchema";

type ParsedDayField = CreateWeeklyScheduleInput["fieldsDaysOfWeek"][number];
type ParsedEmployeeField = ParsedDayField["employees"][number];

function getEmployeeIdByName(
    employeeName: string,
    employees: Employee[],
): string {
    const normalizedName = employeeName.trim().toLowerCase();
    const matches = employees.filter(
        (employee) => employee.name.trim().toLowerCase() === normalizedName,
    );

    if (matches.length === 0) {
        throw new Error(
            `Não há funcionário cadastrado com o nome "${employeeName.trim()}".`,
        );
    }
    if (matches.length > 1) {
        throw new Error(
            `Há mais de um funcionário chamado "${employeeName.trim()}". Escolha um nome único.`,
        );
    }

    const match = matches[0];
    if (!match) {
        throw new Error("Não foi possível identificar o funcionário.");
    }
    return match.id;
}

function createTimeSlots(
    employeesForDay: ParsedEmployeeField[],
    employees: Employee[],
): TimeSlot[] {
    const employeeIdsByHour = new Map<number, Set<string>>();

    for (const employee of employeesForDay) {
        const employeeId = getEmployeeIdByName(
            employee.employeeName,
            employees,
        );
        for (let hour = employee.entry; hour < employee.entry + 10; hour++) {
            let employeeIds = employeeIdsByHour.get(hour);
            if (!employeeIds) {
                employeeIds = new Set<string>();
                employeeIdsByHour.set(hour, employeeIds);
            }
            employeeIds.add(employeeId);
        }
    }

    return [...employeeIdsByHour.entries()]
        .sort(([firstHour], [secondHour]) => firstHour - secondHour)
        .map(([hour, employeeIds]) => ({
            id: hour - 6,
            hour,
            employeeId: [...employeeIds],
        }));
}

export function createWeeklyScheduleDTO(
    year: number,
    month: number,
    startDay: number,
    fieldsDaysOfWeek: CreateWeeklyScheduleInput["fieldsDaysOfWeek"],
    employees: Employee[],
): CreateWeeklyScheduleDTO[] {
    return [
        {
            year,
            month: month + 1,
            startDay,
            daysOfWeek: fieldsDaysOfWeek.map((day) => ({
                id: day.id,
                dayOfWeek: day.dayOfWeek,
                timeSlot: createTimeSlots(day.employees, employees),
            })),
        },
    ];
}
