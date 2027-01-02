import { ServiceSchedule } from "../entities/ServiceSchedule.js";
import type { Employee } from "../entities/Employee.js";
import type { Task } from "../entities/Task.js";
import {
    CustomerTrafficRepository,
    finalDayDTO,
    startDayDTO,
} from "../repositories/CustomerTrafficRepository.js";
import { EmployeeRepository } from "../repositories/EmployeeRepository.js";
import { ServiceScheduleRepository } from "../repositories/ServiceScheduleRepository.js";
import { TaskRepository } from "../repositories/TaskRepository.js";
import { ApiError } from "../utils/APIerror.js";

export class ServiceScheduleService {
    constructor(
        private readonly employeeRepository: EmployeeRepository,
        private readonly customerTrafficRepository: CustomerTrafficRepository,
        private readonly taskRepository: TaskRepository,
        private readonly serviceScheduleRepository: ServiceScheduleRepository,
    ) {}

    private getHighestUrgencyPendingTask(
        tasks: Task[],
        employee: Employee,
    ): Task | undefined {
        return tasks
            .filter(
                (task) =>
                    !task.isFinished &&
                    employee.canPerformRole(task.requiredRole),
            )
            .sort((first, second) => second.urgency - first.urgency)[0];
    }

    async save(
        pharmacyId: number,
        serviceSchedule: ServiceSchedule[],
        startDay: number,
        finalDay: number,
    ): Promise<ServiceSchedule[]> {
        const newServiceSchedule = await this.serviceScheduleRepository.save(
            pharmacyId,
            serviceSchedule,
            startDay,
            finalDay,
        );
        return newServiceSchedule;
    }

    async getAllData(pharmacyId: number): Promise<ServiceSchedule[]> {
        return await this.serviceScheduleRepository.getAllData(pharmacyId);
    }

    async getByDate(pharmacyId: number, day: number): Promise<ServiceSchedule> {
        if (!Number.isInteger(day) || day < 0 || day > 6)
            throw new ApiError(
                "Day not be greater than 6 and must to be a positive integer",
                "ValidationError",
                400,
            );
        return await this.serviceScheduleRepository.getByDate(pharmacyId, day);
    }

    async getById(pharmacyId: number, id: number): Promise<ServiceSchedule> {
        return this.serviceScheduleRepository.getById(pharmacyId, id);
    }

    async delete(pharmacyId: number, id: number): Promise<void> {
        const affectedLine = await this.serviceScheduleRepository.delete(
            pharmacyId,
            id,
        );
        if (affectedLine <= 0)
            throw new ApiError("Id not found", "ValidationError", 404);
        return;
    }

    async deleteByDay(pharmacyId: number, day: number): Promise<void> {
        const affectedLines = await this.serviceScheduleRepository.deleteByDay(
            pharmacyId,
            day,
        );
        if (affectedLines <= 0)
            throw new ApiError(
                "there is not data in this date",
                "ValidationError",
                404,
            );
        return;
    }

    async create(
        pharmacyId: number,
        startDay: startDayDTO,
        finalDay: finalDayDTO,
    ): Promise<ServiceSchedule[]> {
        const [employees, tasks, customerTraffic] = await Promise.all([
            this.employeeRepository.findAll(pharmacyId),
            this.taskRepository.findAll(pharmacyId),
            this.customerTrafficRepository.findBetweenDates(
                pharmacyId,
                startDay,
                finalDay,
            ),
        ]);
        const pendingTasks = tasks.filter((task) => !task.isFinished);
        const schedules: ServiceSchedule[] = [];
        const employeeFinishTimes = new Map<string, number>();
        const MIN_FREE_EMPLOYEE = 2;

        for (let day = startDay; day <= finalDay; day++) {
            const dailySchedule = new ServiceSchedule(
                schedules.length + 1,
                day,
                [],
            );
            for (let hour = 7; hour <= 23; hour++) {
                const currentTime = new Date(2024, 0, 7 + day, hour);
                for (const employee of employees) {
                    const finishTime = employeeFinishTimes.get(employee.id);
                    if (
                        finishTime !== undefined &&
                        finishTime <= currentTime.getTime()
                    ) {
                        employee.isWorking = false;
                        employeeFinishTimes.delete(employee.id);
                    }
                }

                const isPeakHour =
                    customerTraffic?.some(
                        (traffic) =>
                            traffic.dayOfWeek === day &&
                            traffic.hour === hour &&
                            traffic.customerVolume > 30,
                    ) ?? false;

                if (isPeakHour) continue;

                const availableEmployees = employees.filter(
                    (employee) =>
                        !employee.isWorking &&
                        employee.isAvailableAt(currentTime),
                );

                const assignableCount = Math.max(
                    0,
                    availableEmployees.length - MIN_FREE_EMPLOYEE,
                );
                let assignedThisHour = 0;

                if (assignableCount === 0) continue;

                /**
                 * To be implemented later: break time
                 * The client must specify the break
                 * time in the frontend main settings
                 */
                if (hour === 13 || hour === 15 || hour === 16) continue;

                for (const employee of availableEmployees) {
                    if (assignedThisHour >= assignableCount) break;

                    const task = this.getHighestUrgencyPendingTask(
                        pendingTasks,
                        employee,
                    );
                    if (!task) continue;

                    const employeeExit = employee.getExitHour(day);

                    if (!employeeExit) continue;

                    const taskExpectedDuration = Number(task.expectedDuration);

                    if (employeeExit < taskExpectedDuration + hour) continue;

                    dailySchedule.service.push({
                        id: task.id,
                        employeeId: employee.id,
                        hour,
                        task,
                    });
                    employee.isWorking = true;
                    employeeFinishTimes.set(
                        employee.id,
                        currentTime.getTime() +
                            Number(task.expectedDuration) * 60 * 60 * 1000,
                    );
                    pendingTasks.splice(pendingTasks.indexOf(task), 1);

                    /**
                     * Implemented later: team meetings
                     * the client must specify what types
                     * os team meetings they have in
                     * frontend main settings
                     */
                    if (
                        task.name === "Momento Farma" ||
                        task.name === "Momento Super" ||
                        task.name === "Reunião de PED" ||
                        task.name === "Reunião de Liderança"
                    )
                        break;
                    assignedThisHour++;
                }
            }

            schedules.push(dailySchedule);
        }
        return await this.serviceScheduleRepository.save(
            pharmacyId,
            schedules,
            startDay,
            finalDay,
        );
    }
}
