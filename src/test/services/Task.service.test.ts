import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { Task } from "../../entities/Task.js";
import type {
    CreateTaskDTO,
    TaskRepository,
} from "../../repositories/TaskRepository.js";
import { TaskService } from "../../services/Task.service.js";
import { assertApiError } from "../helpers/assertApiError.js";

const task = new Task(1, "Conferir estoque", "60", "pharmacist", "técnica", 3);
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
        deleteResult?: number;
    } = {},
) {
    const calls = {
        create: [] as CreateTaskDTO[],
        findAll: 0,
        delete: [] as number[],
    };
    const repository: TaskRepository = {
        async create(data) {
            calls.create.push(data);
            return task;
        },
        async findAll() {
            calls.findAll++;
            return options.tasks ?? [task];
        },
        async delete(id) {
            calls.delete.push(id);
            return options.deleteResult ?? 1;
        },
    };

    return { repository, calls };
}

describe("TaskService", () => {
    describe("create", () => {
        it("delegates valid task data to the repository", async () => {
            const { repository, calls } = createRepository();
            const service = new TaskService(repository);

            assert.equal(await service.create(validData), task);
            assert.deepEqual(calls.create, [validData]);
        });

        const invalidInputs: Array<[string, CreateTaskDTO, string]> = [
            [
                "a blank task name",
                { ...validData, name: " " },
                "Task name is required",
            ],
            [
                "a blank required role",
                { ...validData, requiredRole: " " },
                "Task required role is a required field",
            ],
            [
                "a zero duration",
                { ...validData, expectedDuration: "0" },
                "Expected Duration must be a positive number",
            ],
            [
                "a non-numeric duration",
                { ...validData, expectedDuration: "invalid" },
                "Expected Duration must be a positive number",
            ],
        ];

        for (const [description, data, message] of invalidInputs) {
            it(`rejects ${description}`, async () => {
                const { repository, calls } = createRepository();
                const service = new TaskService(repository);

                await assertApiError(
                    service.create(data),
                    "ValidationError",
                    400,
                    message,
                );
                assert.equal(calls.create.length, 0);
            });
        }
    });

    describe("findAll", () => {
        it("returns tasks from the repository", async () => {
            const { repository, calls } = createRepository();
            const service = new TaskService(repository);

            assert.deepEqual(await service.findAll(), [task]);
            assert.equal(calls.findAll, 1);
        });

        it("throws not found when no tasks exist", async () => {
            const { repository } = createRepository({ tasks: [] });
            const service = new TaskService(repository);

            await assertApiError(
                service.findAll(),
                "NotFound",
                404,
                "No data founded",
            );
        });
    });

    describe("delete", () => {
        it("delegates the task ID to the repository", async () => {
            const { repository, calls } = createRepository();
            const service = new TaskService(repository);

            await service.delete(1);
            assert.deepEqual(calls.delete, [1]);
        });

        it("throws not found when no task was deleted", async () => {
            const { repository } = createRepository({ deleteResult: 0 });
            const service = new TaskService(repository);

            await assertApiError(
                service.delete(1),
                "NotFound",
                404,
                "Task not found",
            );
        });
    });
});
