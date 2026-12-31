import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { Task } from "../../entities/Task.js";
import type {
    CreateTaskDTO,
    TaskRepository,
    UpdateTaskDTO,
} from "../../repositories/TaskRepository.js";
import { TaskService } from "../../services/Task.service.js";
import { assertApiError } from "../helpers/assertApiError.js";

const task = new Task(
    1,
    "Conferir estoque",
    "60",
    ["pharmacist", "attendant"],
    "técnica",
    3,
);
const validData: CreateTaskDTO = {
    name: task.name,
    category: task.category,
    urgency: String(task.urgency),
    requiredRole: task.requiredRole,
    expectedDuration: task.expectedDuration,
};

function createRepository(
    options: {
        tasks?: Task[];
        findByIdResult?: Task | null;
        deleteResult?: number;
        updateResult?: Task | null;
    } = {},
) {
    const calls = {
        create: [] as Array<[number, CreateTaskDTO]>,
        findAll: 0,
        findById: [] as Array<[number, number]>,
        delete: [] as Array<[number, number]>,
        update: [] as Array<[number, number, UpdateTaskDTO]>,
    };
    const repository: TaskRepository = {
        async create(pharmacyId, data) {
            calls.create.push([pharmacyId, data]);
            return task;
        },
        async findAll() {
            calls.findAll++;
            return options.tasks ?? [task];
        },
        async findById(pharmacyId, id) {
            calls.findById.push([pharmacyId, id]);
            return options.findByIdResult === undefined
                ? task
                : options.findByIdResult;
        },
        async delete(pharmacyId, id) {
            calls.delete.push([pharmacyId, id]);
            return options.deleteResult ?? 1;
        },
        async update(pharmacyId, id, data) {
            calls.update.push([pharmacyId, id, data]);
            return options.updateResult === undefined
                ? task
                : options.updateResult;
        },
    };

    return { repository, calls };
}

describe("TaskService", () => {
    describe("create", () => {
        it("delegates valid task data to the repository", async () => {
            const { repository, calls } = createRepository();
            const service = new TaskService(repository);

            assert.equal(await service.create(7, validData), task);
            assert.deepEqual(calls.create, [[7, validData]]);
        });

        const invalidInputs: Array<[string, CreateTaskDTO, string]> = [
            [
                "a blank task name",
                { ...validData, name: " " },
                "name must be non-empty",
            ],
            [
                "an empty required role array",
                { ...validData, requiredRole: [] },
                "requiredRole must be a non-empty array",
            ],
            [
                "a blank required role item",
                { ...validData, requiredRole: ["pharmacist", " "] },
                "requiredRole items must be non-empty strings",
            ],
            [
                "a zero duration",
                { ...validData, expectedDuration: "0" },
                "expectedDuration must be a positive integer",
            ],
            [
                "a negative duration",
                { ...validData, expectedDuration: "-13" },
                "expectedDuration must be a positive integer",
            ],
            [
                "a fractional duration",
                { ...validData, expectedDuration: "1.5" },
                "expectedDuration must be a positive integer",
            ],
            [
                "a non-numeric duration",
                { ...validData, expectedDuration: "invalid" },
                "expectedDuration must be a positive integer",
            ],
        ];

        for (const [description, data, message] of invalidInputs) {
            it(`rejects ${description}`, async () => {
                const { repository, calls } = createRepository();
                const service = new TaskService(repository);

                await assertApiError(
                    service.create(7, data),
                    "ValidationError",
                    400,
                    message,
                );
                assert.equal(calls.create.length, 0);
            });
        }

        it("rejects a scalar required role", async () => {
            const { repository, calls } = createRepository();
            const service = new TaskService(repository);
            const data = {
                ...validData,
                requiredRole: "pharmacist",
            } as unknown as CreateTaskDTO;

            await assertApiError(
                service.create(7, data),
                "ValidationError",
                400,
                "requiredRole must be a non-empty array",
            );
            assert.equal(calls.create.length, 0);
        });
    });

    describe("update", () => {
        it("delegates multiple required roles to the repository", async () => {
            const { repository, calls } = createRepository();
            const service = new TaskService(repository);

            await service.update(7, 1, {
                requiredRole: ["pharmacist", "attendant"],
            });

            assert.deepEqual(calls.update, [
                [7, 1, { requiredRole: ["pharmacist", "attendant"] }],
            ]);
        });

        it("rejects an empty required role array", async () => {
            const { repository, calls } = createRepository();
            const service = new TaskService(repository);

            await assertApiError(
                service.update(7, 1, { requiredRole: [] }),
                "ValidationError",
                400,
                "requiredRole must be a non-empty array",
            );
            assert.equal(calls.update.length, 0);
        });

        it("rejects blank required role items", async () => {
            const { repository, calls } = createRepository();
            const service = new TaskService(repository);

            await assertApiError(
                service.update(7, 1, { requiredRole: ["attendant", " "] }),
                "ValidationError",
                400,
                "requiredRole items must be non-empty strings",
            );
            assert.equal(calls.update.length, 0);
        });
    });

    describe("findAll", () => {
        it("returns tasks from the repository", async () => {
            const { repository, calls } = createRepository();
            const service = new TaskService(repository);

            assert.deepEqual(await service.findAll(7), [task]);
            assert.equal(calls.findAll, 1);
        });

        it("returns an empty list when no tasks exist", async () => {
            const { repository } = createRepository({ tasks: [] });
            const service = new TaskService(repository);

            assert.deepEqual(await service.findAll(7), []);
        });
    });

    describe("delete", () => {
        it("delegates the task ID to the repository", async () => {
            const { repository, calls } = createRepository();
            const service = new TaskService(repository);

            await service.delete(7, 1);
            assert.deepEqual(calls.delete, [[7, 1]]);
        });

        it("throws not found when no task was deleted", async () => {
            const { repository } = createRepository({ deleteResult: 0 });
            const service = new TaskService(repository);

            await assertApiError(
                service.delete(7, 1),
                "NotFound",
                404,
                "Task not found",
            );
        });
    });
});
