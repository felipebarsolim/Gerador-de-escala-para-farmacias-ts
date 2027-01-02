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
    const savedRanges: Array<[number, number]> = [];
    const repositoryPharmacyIds: number[] = [];
    const employeeRepository = {
        async findAll(pharmacyId: number) {
            repositoryPharmacyIds.push(pharmacyId);
            return employees;
        },
    } as unknown as EmployeeRepository;
    const taskRepository = {
        async findAll(pharmacyId: number) {
            repositoryPharmacyIds.push(pharmacyId);
            return tasks;
        },
    } as unknown as TaskRepository;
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
        async findBetweenDates(pharmacyId: number) {
            repositoryPharmacyIds.push(pharmacyId);
            return traffic;
        },
        async update(_pharmacyId, id, data) {
            return new CustomerTraffic(id, 1, 7, data.customerVolume);
        },
    } as CustomerTrafficRepository;
    const serviceScheduleRepository = {
        async save(
            pharmacyId: number,
            schedules: ServiceSchedule[],
            startDay: number,
            finalDay: number,
        ) {
            repositoryPharmacyIds.push(pharmacyId);
            savedSchedules.push(schedules);
            savedRanges.push([startDay, finalDay]);
            return schedules;
        },
    } as unknown as ServiceScheduleRepository;
    const service = new ServiceScheduleService(
        employeeRepository,
        customerTrafficRepository,
        taskRepository,
        serviceScheduleRepository,
    );

    return { service, savedSchedules, savedRanges, repositoryPharmacyIds };
}

describe("ServiceScheduleService", () => {
    it("not assign a task if employee exits before current hour + expected", async () => {
        const employees = ["1", "2", "3"].map(
            (id) =>
                new Employee(id, `Employee ${id}`, "attendant", [
                    { day: 1, entry: 7, exit: 11 },
                ]),
        );
        const tasks = [
            new Task(1, "Task one", "5", ["attendant"], "execução", 5),
        ];

        const { service, savedSchedules, repositoryPharmacyIds } =
            createService(employees, tasks, [new CustomerTraffic(1, 1, 8, 31)]);

        await service.create(7, 1, 1);
        assert.deepEqual(repositoryPharmacyIds, [7, 7, 7, 7]);

        assert.deepEqual(savedSchedules[0]?.[0]?.service, []);
    });
    it("releases employees after task duration and skips peak hours", async () => {
        const employees = ["1", "2", "3", "4"].map(
            (id) =>
                new Employee(id, `Employee ${id}`, "attendant", [
                    { day: 1, entry: 7, exit: 11 },
                ]),
        );
        const tasks = [
            new Task(1, "Task one", "2", ["attendant"], "execução", 5),
            new Task(2, "Task two", "1", ["attendant"], "execução", 4),
        ];
        const { service, savedSchedules, repositoryPharmacyIds } =
            createService(employees, tasks, [new CustomerTraffic(1, 1, 8, 31)]);

        await service.create(7, 1, 1);
        assert.deepEqual(repositoryPharmacyIds, [7, 7, 7, 7]);

        assert.deepEqual(
            savedSchedules[0]?.[0]?.service.map(({ task, hour }) => ({
                taskId: task.id,
                hour,
            })),
            [
                { taskId: 1, hour: 7 },
                { taskId: 2, hour: 7 },
            ],
        );
        assert.ok(employees.every((employee) => !employee.isWorking));
    });

    it("saves a schedule once for the complete requested day range", async () => {
        const employees = ["1", "2", "3", "4"].map(
            (id) =>
                new Employee(id, `Employee ${id}`, "attendant", [
                    { day: 1, entry: 7, exit: 11 },
                    { day: 2, entry: 7, exit: 11 },
                    { day: 3, entry: 7, exit: 11 },
                ]),
        );
        const { service, savedSchedules, savedRanges } = createService(
            employees,
            [],
        );

        await service.create(7, 1, 3);

        assert.deepEqual(savedRanges, [[1, 3]]);
        assert.equal(savedSchedules.length, 1);
        assert.deepEqual(
            savedSchedules[0]?.map((schedule) => schedule.day),
            [1, 2, 3],
        );
    });

    it("assigns one task when exactly three employees are available", async () => {
        const employees = ["1", "2", "3"].map(
            (id) =>
                new Employee(id, `Employee ${id}`, "attendant", [
                    { day: 1, entry: 7, exit: 11 },
                ]),
        );
        const tasks = [
            new Task(1, "Task one", "1", ["attendant"], "execução", 5),
        ];
        const { service, savedSchedules } = createService(employees, tasks);

        await service.create(7, 1, 1);

        assert.equal(savedSchedules[0]?.[0]?.service.length, 1);
        assert.ok(employees.every((employee) => !employee.isWorking));
    });

    it("assigns exactly three tasks in an hour when five employees are available", async () => {
        const employees = ["1", "2", "3", "4", "5"].map(
            (id) =>
                new Employee(id, `Employee ${id}`, "attendant", [
                    { day: 1, entry: 7, exit: 13 },
                ]),
        );
        const tasks = [1, 2, 3, 4, 5].map(
            (id) =>
                new Task(id, `Task ${id}`, "5", ["attendant"], "execução", 5),
        );
        const { service, savedSchedules } = createService(employees, tasks);

        await service.create(7, 1, 1);

        const dailySchedule = savedSchedules[0]?.[0];
        assert.equal(
            dailySchedule?.service.filter(({ hour }) => hour === 7).length,
            3,
        );
        assert.equal(dailySchedule?.service.length, 3);
    });

    it("does not consume an assignment slot when the first employee is unqualified", async () => {
        const employees = [
            new Employee("incompatible", "Incompatible", "cashier", [
                { day: 1, entry: 7, exit: 13 },
            ]),
            new Employee("qualified", "Qualified", "attendant", [
                { day: 1, entry: 7, exit: 13 },
            ]),
            new Employee("other-1", "Other 1", "cashier", [
                { day: 1, entry: 7, exit: 13 },
            ]),
            new Employee("other-2", "Other 2", "cashier", [
                { day: 1, entry: 7, exit: 13 },
            ]),
        ];
        const tasks = [
            new Task(1, "Attendant task", "5", ["attendant"], "execução", 5),
        ];
        const { service, savedSchedules } = createService(employees, tasks);

        await service.create(7, 1, 1);

        assert.deepEqual(
            savedSchedules[0]?.[0]?.service.map(({ employeeId, hour }) => ({
                employeeId,
                hour,
            })),
            [{ employeeId: "qualified", hour: 7 }],
        );
    });

    it("does not assign tasks when exactly two employees are available", async () => {
        const employees = ["1", "2"].map(
            (id) =>
                new Employee(id, `Employee ${id}`, "attendant", [
                    { day: 1, entry: 7, exit: 11 },
                ]),
        );
        const tasks = [
            new Task(1, "Task one", "1", ["attendant"], "execução", 5),
        ];
        const { service, savedSchedules } = createService(employees, tasks);

        await service.create(7, 1, 1);

        assert.deepEqual(savedSchedules[0]?.[0]?.service, []);
        assert.ok(employees.every((employee) => !employee.isWorking));
    });

    it("assigns the most urgent task the employee is qualified to perform", async () => {
        const employees = ["1", "2", "3", "4"].map(
            (id) =>
                new Employee(id, `Employee ${id}`, "attendant", [
                    { day: 1, entry: 7, exit: 11 },
                ]),
        );
        const tasks = [
            new Task(1, "Cashier task", "1", ["cashier"], "financeiro", 5),
            new Task(
                2,
                "Attendant task",
                "1",
                ["cashier", "attendant"],
                "execução",
                3,
            ),
        ];
        const { service, savedSchedules } = createService(employees, tasks);

        await service.create(7, 1, 1);

        assert.deepEqual(
            savedSchedules[0]?.[0]?.service.map(({ task }) => task.id),
            [2],
        );
    });

    it("does not assign finished tasks", async () => {
        const employees = ["1", "2", "3", "4"].map(
            (id) =>
                new Employee(id, `Employee ${id}`, "attendant", [
                    { day: 1, entry: 7, exit: 11 },
                ]),
        );
        const tasks = [
            new Task(
                1,
                "Finished task",
                "1",
                ["attendant"],
                "execução",
                5,
                true,
            ),
            new Task(2, "Pending Task", "1", ["attendant"], "execução", 1),
        ];
        const { service, savedSchedules } = createService(employees, tasks);
        await service.create(7, 1, 1);
        assert.deepEqual(
            savedSchedules[0]?.[0]?.service.map(({ task, hour }) => ({
                taskId: task.id,
                hour,
            })),
            [{ taskId: 2, hour: 7 }],
        );
    });

    it("assigns any task to a manager", async () => {
        const employees = [
            new Employee("1", "Manager", "manager", [
                { day: 1, entry: 7, exit: 11 },
            ]),
            ...["2", "3", "4"].map(
                (id) =>
                    new Employee(id, `Employee ${id}`, "attendant", [
                        { day: 1, entry: 7, exit: 11 },
                    ]),
            ),
        ];

        const tasks = [
            new Task(1, "Pharmacist Task", "1", ["pharmacist"], "técnica", 5),
        ];

        const { service, savedSchedules } = createService(employees, tasks);
        await service.create(7, 1, 1);
        assert.deepEqual(
            savedSchedules[0]?.[0]?.service.map(({ employeeId, hour }) => ({
                employeeId,
                hour,
            })),
            [{ employeeId: "1", hour: 7 }],
        );
    });

    it("does not count employees outside their shift as free", async () => {
        const employees = [
            ...["1", "2"].map(
                (id) =>
                    new Employee(id, `Employee ${id}`, "attendant", [
                        { day: 1, entry: 7, exit: 11 },
                    ]),
            ),
            new Employee("4", "Employee 4", "attendant", [
                { day: 2, entry: 7, exit: 11 },
            ]),
        ];
        const tasks = [
            new Task(1, "Task one", "1", ["attendant"], "execução", 5),
            new Task(2, "Task two", "1", ["attendant"], "execução", 4),
        ];
        const { service, savedSchedules } = createService(employees, tasks);
        await service.create(7, 1, 1);
        assert.deepEqual(savedSchedules[0]?.[0]?.service, []);
    });

    it("assign tasks when customer volume is exactly 30", async () => {
        const employees = ["1", "2", "3", "4"].map(
            (id) =>
                new Employee(id, `Employee ${id}`, "attendant", [
                    { day: 1, entry: 7, exit: 11 },
                ]),
        );
        const tasks = [
            new Task(1, "Task one", "1", ["attendant"], "execução", 5),
        ];
        const { service, savedSchedules } = createService(employees, tasks, [
            new CustomerTraffic(1, 1, 7, 30),
        ]);
        await service.create(7, 1, 1);
        assert.deepEqual(
            savedSchedules[0]?.[0]?.service.map(({ task, hour }) => ({
                taskId: task.id,
                hour,
            })),
            [{ taskId: 1, hour: 7 }],
        );
    });
});
