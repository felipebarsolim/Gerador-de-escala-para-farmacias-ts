import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { CustomerTraffic } from "../../entities/CustomerTraffic.js";
import { Employee } from "../../entities/Employee.js";
import { ServiceSchedule } from "../../entities/ServiceSchedule.js";
import { Task } from "../../entities/Task.js";
import type { CustomerTrafficRepository } from "../../repositories/CustomerTrafficRepository.js";
import type { EmployeeRepository } from "../../repositories/EmployeeRepository.js";
import type { ServiceScheduleRepository } from "../../repositories/ServiceScheduleRepository.js";
import type { TaskRepository } from "../../repositories/TaskRepository.js";
import { ServiceScheduleService } from "../../services/ServiceSchedule.service.js";

function createService(
    employees: Employee[],
    tasks: Task[],
    traffic: CustomerTraffic[] = [],
) {
    const savedSchedules: ServiceSchedule[][] = [];
    const employeeRepository = {
        async findAll() {
            return employees;
        },
    } as EmployeeRepository;
    const taskRepository = {
        async findAll() {
            return tasks;
        },
    } as TaskRepository;
    const customerTrafficRepository = {
        async create() {
            return [];
        },
        async delete() {
            return 0;
        },
        async findAll() {
            return [];
        },
        async findById() {
            return null;
        },
        async findByHour() {
            return [];
        },
        async findBetweenDates() {
            return traffic;
        },
    } as CustomerTrafficRepository;
    const serviceScheduleRepository = {
        async save(schedules: ServiceSchedule[]) {
            savedSchedules.push(schedules);
            return schedules;
        },
        async deleteByDay() {
            return 0;
        },
    } as ServiceScheduleRepository;
    const service = new ServiceScheduleService(
        employeeRepository,
        customerTrafficRepository,
        taskRepository,
        serviceScheduleRepository,
    );

    return { service, savedSchedules };
}

describe("ServiceScheduleService", () => {
    it("releases employees after task duration and skips peak hours", async () => {
        const employees = ["1", "2", "3"].map(
            (id) =>
                new Employee(id, `Employee ${id}`, "attendant", [
                    { day: 1, entry: 7, exit: 11 },
                ]),
        );
        const tasks = [
            new Task(1, "Task one", "2", "attendant", "execução", 5),
            new Task(2, "Task two", "1", "attendant", "execução", 4),
        ];
        const { service, savedSchedules } = createService(
            employees,
            tasks,
            [new CustomerTraffic(1, 1, 8, 31)],
        );

        await service.create(1, 1);

        assert.deepEqual(
            savedSchedules[0]?.[0]?.service.map(({ task, hour }) => ({
                taskId: task.id,
                hour,
            })),
            [
                { taskId: 1, hour: 7 },
                { taskId: 2, hour: 9 },
            ],
        );
        assert.ok(employees.every((employee) => !employee.isWorking));
    });

    it("does not assign tasks when fewer than three employees are available", async () => {
        const employees = ["1", "2"].map(
            (id) =>
                new Employee(id, `Employee ${id}`, "attendant", [
                    { day: 1, entry: 7, exit: 11 },
                ]),
        );
        const tasks = [
            new Task(1, "Task one", "1", "attendant", "execução", 5),
        ];
        const { service, savedSchedules } = createService(employees, tasks);

        await service.create(1, 1);

        assert.deepEqual(savedSchedules[0]?.[0]?.service, []);
        assert.ok(employees.every((employee) => !employee.isWorking));
    });

    it("assigns the most urgent task the employee is qualified to perform", async () => {
        const employees = ["1", "2", "3"].map(
            (id) =>
                new Employee(id, `Employee ${id}`, "attendant", [
                    { day: 1, entry: 7, exit: 11 },
                ]),
        );
        const tasks = [
            new Task(1, "Cashier task", "1", "cashier", "financeiro", 5),
            new Task(2, "Attendant task", "1", "attendant", "execução", 3),
        ];
        const { service, savedSchedules } = createService(employees, tasks);

        await service.create(1, 1);

        assert.deepEqual(
            savedSchedules[0]?.[0]?.service.map(({ task }) => task.id),
            [2],
        );
    });
});
