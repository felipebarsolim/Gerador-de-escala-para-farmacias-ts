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

describe("ServiceScheduleService", () => {
    it("releases an employee after task duration and skips peak hours", async () => {
        const employee = new Employee(
            "employee-1",
            "Alex",
            "attendant",
            [{ day: 1, entry: 7, exit: 11 }],
        );
        const tasks = [
            new Task(1, "Task one", "2", "attendant", "execução", 5),
            new Task(2, "Task two", "1", "attendant", "execução", 4),
        ];
        const employeeRepository = {
            async findAll() {
                return [employee];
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
                return [new CustomerTraffic(1, 1, 8, 31)];
            },
        } as CustomerTrafficRepository;
        const savedSchedules: ServiceSchedule[][] = [];
        const serviceScheduleRepository = {
            async save(schedules: ServiceSchedule[]) {
                savedSchedules.push(schedules);
                return schedules;
            },
        } as ServiceScheduleRepository;
        const service = new ServiceScheduleService(
            employeeRepository,
            customerTrafficRepository,
            taskRepository,
            serviceScheduleRepository,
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
        assert.equal(employee.isWorking, false);
    });
});
