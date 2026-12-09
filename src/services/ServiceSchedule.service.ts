import { ServiceSchedule } from "../entities/ServiceSchedule.js";
import type { Employee } from "../entities/Employee.js";
import type { Task } from "../entities/Task.js";
import {
    CustomerTrafficRepository,
    finalDayDTO,
    inicialDayDTO,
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
                    !task.isFinished && employee.canPerformRole(task.requiredRole),
            )
            .sort((first, second) => second.urgency - first.urgency)[0];
    }

    async save(serviceSchedule: ServiceSchedule[]): Promise<ServiceSchedule[]> {
        const newServiceSchedule =
            await this.serviceScheduleRepository.save(serviceSchedule);
        return newServiceSchedule;
    }

    async getAllData(): Promise<ServiceSchedule[]> {
        return await this.serviceScheduleRepository.getAllData();
    }

    async getByDate(day: number): Promise<ServiceSchedule> {
        if (day < 0 && day > 31)
            throw new ApiError(
                "Day not be greater than 31 and must to be a positive integer",
                "ValidationError",
                400,
            );
        return await this.serviceScheduleRepository.getByDate(day);
    }

    async getById(id: number): Promise<ServiceSchedule> {
        return this.serviceScheduleRepository.getById(id);
    }

    async delete(id: number): Promise<void> {
        const affectedLine = await this.serviceScheduleRepository.delete(id);
        if (affectedLine <= 0)
            throw new ApiError("Id not found", "ValidationError", 404);
        return;
    }

    async create(
        inicialDay: inicialDayDTO,
        finalDay: finalDayDTO,
    ): Promise<ServiceSchedule[]> {
        const [employees, tasks, customerTraffic] = await Promise.all([
            this.employeeRepository.findAll(),
            this.taskRepository.findAll(),
            this.customerTrafficRepository.findBetweenDates(
                inicialDay,
                finalDay,
            ),
        ]);
        const pendingTasks = tasks.filter((task) => !task.isFinished);
        const schedules: ServiceSchedule[] = [];
        const employeeFinishTimes = new Map<string, number>();

        for (let day = inicialDay; day <= finalDay; day++) {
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
                if (availableEmployees.length < 3) continue;

                for (const employee of availableEmployees) {
                    const availableCount = availableEmployees.filter(
                        (availableEmployee) => !availableEmployee.isWorking,
                    ).length;
                    if (availableCount < 3) break;

                    const task = this.getHighestUrgencyPendingTask(
                        pendingTasks,
                        employee,
                    );
                    if (!task) continue;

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
                }
            }

            schedules.push(dailySchedule);
        }
        return await this.serviceScheduleRepository.save(schedules);
    }
}
