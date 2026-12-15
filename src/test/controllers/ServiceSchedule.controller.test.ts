import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { ServiceSchedule } from "../../entities/ServiceSchedule.js";
import { ServiceScheduleController } from "../../controllers/ServiceSchedule.controller.js";
import type { ServiceScheduleService } from "../../services/ServiceSchedule.service.js";
import { ApiError } from "../../utils/APIerror.js";
import { createHttpMocks } from "../helpers/httpMocks.js";

const schedule = new ServiceSchedule(1, 1, []);

function createService() {
    const calls = {
        create: [] as Array<[number, number]>,
        getAllData: 0,
        getById: [] as number[],
        getByDate: [] as number[],
        delete: [] as number[],
    };
    const service = {
        async create(inicialDay: number, finalDay: number) {
            calls.create.push([inicialDay, finalDay]);
            return [schedule];
        },
        async getAllData() {
            calls.getAllData++;
            return [schedule];
        },
        async getById(id: number) {
            calls.getById.push(id);
            return schedule;
        },
        async getByDate(day: number) {
            calls.getByDate.push(day);
            return schedule;
        },
        async delete(id: number) {
            calls.delete.push(id);
        },
    } as unknown as ServiceScheduleService;

    return { service, calls };
}

describe("ServiceScheduleController", () => {
    it("creates a schedule for a valid weekday range", async () => {
        const { service, calls } = createService();
        const controller = new ServiceScheduleController(service);
        const http = createHttpMocks({ inicialDay: 1, finalDay: 3 });

        await controller.create(http.req, http.res, http.next);

        assert.deepEqual(calls.create, [[1, 3]]);
        assert.equal(http.state.statusCode, 201);
        assert.deepEqual(http.state.body, [schedule]);
        assert.deepEqual(http.errors, []);
    });

    for (const [description, body] of [
        ["a non-object body", null],
        ["a missing day", { inicialDay: 1 }],
        [
            "a weekday outside the supported range",
            {
                inicialDay: 0,
                finalDay: 7,
            },
        ],
        [
            "a reversed weekday range",
            {
                inicialDay: 4,
                finalDay: 2,
            },
        ],
    ] as const) {
        it(`rejects ${description} before calling the service`, async () => {
            const { service, calls } = createService();
            const controller = new ServiceScheduleController(service);
            const http = createHttpMocks(body);

            await controller.create(http.req, http.res, http.next);

            assert.equal(http.errors.length, 1);
            assert.ok(http.errors[0] instanceof ApiError);
            assert.equal((http.errors[0] as ApiError).statusCode, 400);
            assert.deepEqual(calls.create, []);
        });
    }

    it("gets a schedule by valid ID", async () => {
        const { service, calls } = createService();
        const controller = new ServiceScheduleController(service);
        const http = createHttpMocks(undefined, { id: "1" });

        await controller.getById(http.req, http.res, http.next);

        assert.deepEqual(calls.getById, [1]);
        assert.equal(http.state.statusCode, 200);
        assert.equal(http.state.body, schedule);
    });

    it("rejects an invalid ID without calling the service", async () => {
        const { service, calls } = createService();
        const controller = new ServiceScheduleController(service);
        const http = createHttpMocks(undefined, { id: "1.5" });

        await controller.delete(http.req, http.res, http.next);

        assert.equal(http.errors.length, 1);
        assert.ok(http.errors[0] instanceof ApiError);
        assert.deepEqual(calls.delete, []);
    });
});
