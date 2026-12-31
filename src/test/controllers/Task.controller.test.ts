import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { Task } from "../../entities/Task.js";
import type { CreateTaskDTO } from "../../repositories/TaskRepository.js";
import { TaskController } from "../../controllers/Task.controller.js";
import type { TaskService } from "../../services/Task.service.js";
import { ApiError } from "../../utils/APIerror.js";
import { createHttpMocks } from "../helpers/httpMocks.js";

const task = new Task(
    1,
    "Conferir estoque",
    "60",
    ["pharmacist", "attendant"],
    "técnica",
    3,
);
const taskBody: CreateTaskDTO = {
    name: task.name,
    urgency: String(task.urgency),
    requiredRole: task.requiredRole,
    category: task.category,
    expectedDuration: task.expectedDuration,
};

function createService(createError?: Error) {
    const calls = {
        create: [] as Array<[number, CreateTaskDTO]>,
        findAll: 0,
        delete: [] as Array<[number, number]>,
    };
    const service = {
        async create(pharmacyId: number, data: CreateTaskDTO) {
            calls.create.push([pharmacyId, data]);
            if (createError) throw createError;
            return task;
        },
        async findAll() {
            calls.findAll++;
            return [task];
        },
        async delete(pharmacyId: number, id: number) {
            calls.delete.push([pharmacyId, id]);
        },
    } as unknown as TaskService;

    return { service, calls };
}

describe("TaskController", () => {
    it("creates a task and responds with 201", async () => {
        const { service, calls } = createService();
        const controller = new TaskController(service);
        const http = createHttpMocks(taskBody);

        await controller.create(http.req, http.res, http.next);

        assert.deepEqual(calls.create, [[7, taskBody]]);
        assert.equal(http.state.statusCode, 201);
        assert.equal(http.state.body, task);
        assert.deepEqual(http.errors, []);
    });

    it("passes create errors to the error middleware", async () => {
        const error = new Error("create failed");
        const { service } = createService(error);
        const controller = new TaskController(service);
        const http = createHttpMocks(taskBody);

        await controller.create(http.req, http.res, http.next);

        assert.deepEqual(http.errors, [error]);
        assert.equal(http.state.statusCode, undefined);
    });

    it("returns all tasks with status 200", async () => {
        const { service, calls } = createService();
        const controller = new TaskController(service);
        const http = createHttpMocks();

        await controller.findAll(http.req, http.res, http.next);

        assert.equal(calls.findAll, 1);
        assert.equal(http.state.statusCode, 200);
        assert.deepEqual(http.state.body, [task]);
    });

    it("deletes a task by numeric ID", async () => {
        const { service, calls } = createService();
        const controller = new TaskController(service);
        const http = createHttpMocks(undefined, { id: "1" });

        await controller.delete(http.req, http.res, http.next);

        assert.deepEqual(calls.delete, [[7, 1]]);
        assert.equal(http.state.statusCode, 200);
        assert.deepEqual(http.errors, []);
    });

    it("rejects a non-numeric ID without calling the service", async () => {
        const { service, calls } = createService();
        const controller = new TaskController(service);
        const http = createHttpMocks(undefined, { id: "invalid" });

        await controller.delete(http.req, http.res, http.next);

        assert.equal(http.errors.length, 1);
        assert.ok(http.errors[0] instanceof ApiError);
        assert.equal((http.errors[0] as ApiError).statusCode, 400);
        assert.deepEqual(calls.delete, []);
    });
});
