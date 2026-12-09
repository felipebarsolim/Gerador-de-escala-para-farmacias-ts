import { ServiceSchedule } from "../entities/ServiceSchedule.js";
import type { Task } from "../entities/Task.js";
import {
    CustomerTrafficRepository,
    finalDayDTO,
    inicialDayDTO,
} from "../repositories/CustomerTrafficRepository.js";
import { EmployeeRepository } from "../repositories/EmployeeRepository.js";
import { ServiceScheduleRepository } from "../repositories/ServiceScheduleRepository.js";
import { TaskRepository } from "../repositories/TaskRepository.js";

export class ServiceScheduleService {
    constructor(
        private readonly employeeRepository: EmployeeRepository,
        private readonly customerTrafficRepository: CustomerTrafficRepository,
        private readonly taskRepository: TaskRepository,
        private readonly serviceScheduleRepository: ServiceScheduleRepository,
    ) {}

    private getHighestUrgencyPendingTask(tasks: Task[]): Task | undefined {
        return tasks
            .filter((task) => !task.isFinished)
            .sort((first, second) => second.urgency - first.urgency)[0];
    }

    async save(serviceSchedule: ServiceSchedule[]): Promise<ServiceSchedule[]> {
        const newServiceSchedule =
            await this.serviceScheduleRepository.save(serviceSchedule);
        return newServiceSchedule;
    }

    async create(
        inicialDay: inicialDayDTO,
        finalDay: finalDayDTO,
    ): Promise<void> {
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

                for (const employee of employees) {
                    if (!employee.isAvailableAt(currentTime)) continue;
                    if (employee.isWorking) continue;

                    const task =
                        this.getHighestUrgencyPendingTask(pendingTasks);
                    if (!task || !employee.canPerformRole(task.requiredRole)) {
                        continue;
                    }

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
        this.serviceScheduleRepository.save(schedules);
    }
}
