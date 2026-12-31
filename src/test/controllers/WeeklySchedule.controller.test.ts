import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
    WeeklySchedule,
    type CreateWeeklyScheduleData,
} from "../../entities/WeeklySchedule.js";
import { WeeklyScheduleController } from "../../controllers/WeeklySchedule.controller.js";
import type { WeeklyScheduleService } from "../../services/WeeklySchedule.service.js";
import { ApiError } from "../../utils/APIerror.js";
import { createHttpMocks } from "../helpers/httpMocks.js";

const validDay = {
    id: 1,
    dayOfWeek: 1,
    timeSlot: [{ id: 1, hour: 8, employeeId: ["employee-01"] }],
};
const validSchedule = {
    year: 2026,
    month: 12,
    startDay: 1,
    daysOfWeek: [validDay],
};
const validPayload = [validSchedule];

function createService() {
    const calls: Array<[number, CreateWeeklyScheduleData[]]> = [];
    const findByIdCalls: Array<[number, number]> = [];
    const service = {
        async create(pharmacyId: number, data: CreateWeeklyScheduleData[]) {
            calls.push([pharmacyId, data]);
            return data;
        },
        async findById(pharmacyId: number, id: number) {
            findByIdCalls.push([pharmacyId, id]);
            return new WeeklySchedule(id, 2026, 12, 1, [validDay]);
        },
        async getAllData() {
            return [];
        },
        async delete() {},
    } as unknown as WeeklyScheduleService;

    return { service, calls, findByIdCalls };
}

describe("WeeklyScheduleController", () => {
    it("validates and creates a weekly schedule batch", async () => {
        const { service, calls } = createService();
        const controller = new WeeklyScheduleController(service);
        const http = createHttpMocks(validPayload);

        await controller.create(http.req, http.res, http.next);

        assert.equal(calls.length, 1);
        assert.deepEqual(calls[0], [
            7,
            [
                {
                    year: 2026,
                    month: 12,
                    startDay: 1,
                    daysOfWeek: [validDay],
                },
            ],
        ]);
        assert.equal(http.state.statusCode, 201);
        assert.deepEqual(http.errors, []);
    });

    it("finds a weekly schedule by a valid ID", async () => {
        const { service, findByIdCalls } = createService();
        const controller = new WeeklyScheduleController(service);
        const http = createHttpMocks(undefined, { id: "4" });

        await controller.findById(http.req, http.res, http.next);

        assert.deepEqual(findByIdCalls, [[7, 4]]);
        assert.equal(http.state.statusCode, 200);
        assert.deepEqual(
            http.state.body,
            new WeeklySchedule(4, 2026, 12, 1, [validDay]),
        );
        assert.deepEqual(http.errors, []);
    });

    it("rejects an invalid ID before calling the service", async () => {
        const { service, findByIdCalls } = createService();
        const controller = new WeeklyScheduleController(service);
        const http = createHttpMocks(undefined, { id: "0" });

        await controller.findById(http.req, http.res, http.next);

        assert.equal(http.errors.length, 1);
        assert.ok(http.errors[0] instanceof ApiError);
        assert.equal((http.errors[0] as ApiError).statusCode, 400);
        assert.deepEqual(findByIdCalls, []);
    });

    for (const [description, payload] of [
        ["a non-array body", { month: 12 }],
        ["an empty batch", []],
        [
            "an invalid weekday",
            [
                {
                    ...validSchedule,
                    daysOfWeek: [{ ...validDay, dayOfWeek: 7 }],
                },
            ],
        ],
        [
            "a start day that does not exist in the selected month",
            [
                {
                    ...validSchedule,
                    year: 2025,
                    month: 2,
                    startDay: 29,
                },
            ],
        ],
        [
            "an invalid employee ID list",
            [
                {
                    ...validSchedule,
                    daysOfWeek: [
                        {
                            ...validDay,
                            timeSlot: [
                                {
                                    id: 1,
                                    hour: 8,
                                    employeeId: [123],
                                },
                            ],
                        },
                    ],
                },
            ],
        ],
    ] as const) {
        it(`rejects ${description} before calling the service`, async () => {
            const { service, calls } = createService();
            const controller = new WeeklyScheduleController(service);
            const http = createHttpMocks(payload);

            await controller.create(http.req, http.res, http.next);

            assert.equal(http.errors.length, 1);
            assert.ok(http.errors[0] instanceof ApiError);
            assert.equal((http.errors[0] as ApiError).statusCode, 400);
            assert.deepEqual(calls, []);
        });
    }
});
