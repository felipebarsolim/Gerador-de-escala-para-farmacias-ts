import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { CustomerTraffic } from "../../entities/CustomerTraffic.js";
import { CustomerTrafficController } from "../../controllers/CustomerTraffic.controller.js";
import type {
    CustomerTrafficDTO,
    finalDayDTO,
    startDayDTO,
} from "../../repositories/CustomerTrafficRepository.js";
import type { CustomerTrafficService } from "../../services/customerTraffic.service.js";
import { ApiError } from "../../utils/APIerror.js";
import { createHttpMocks } from "../helpers/httpMocks.js";

const traffic = new CustomerTraffic(1, 1, 7, 8);
const otherTraffic = new CustomerTraffic(2, 1, 8, 12);
const trafficBatch: CustomerTrafficDTO[] = [
    { dayOfWeek: 1, hour: 7, customerVolume: 8 },
    { dayOfWeek: 1, hour: 8, customerVolume: 12 },
];

function createService(options: { rangeError?: Error } = {}) {
    const calls = {
        create: [] as Array<[number, CustomerTrafficDTO[]]>,
        delete: [] as Array<[number, number]>,
        findAll: 0,
        findById: [] as Array<[number, number]>,
        findByHour: [] as Array<[number, number]>,
        findBetweenDates: [] as Array<[number, startDayDTO, finalDayDTO]>,
    };
    const service = {
        async create(pharmacyId: number, data: CustomerTrafficDTO[]) {
            calls.create.push([pharmacyId, data]);
            return [traffic, otherTraffic];
        },
        async delete(pharmacyId: number, id: number) {
            calls.delete.push([pharmacyId, id]);
        },
        async findAll() {
            calls.findAll++;
            return [traffic, otherTraffic];
        },
        async findById(pharmacyId: number, id: number) {
            calls.findById.push([pharmacyId, id]);
            return traffic;
        },
        async findByHour(pharmacyId: number, hour: number) {
            calls.findByHour.push([pharmacyId, hour]);
            return [traffic, otherTraffic];
        },
        async findBetweenDates(
            pharmacyId: number,
            startDay: startDayDTO,
            finalDay: finalDayDTO,
        ) {
            calls.findBetweenDates.push([pharmacyId, startDay, finalDay]);
            if (options.rangeError) throw options.rangeError;
            return [traffic, otherTraffic];
        },
    } as unknown as CustomerTrafficService;

    return { service, calls };
}

describe("CustomerTrafficController", () => {
    it("creates a non-empty DTO batch and responds with 201", async () => {
        const { service, calls } = createService();
        const controller = new CustomerTrafficController(service);
        const http = createHttpMocks(trafficBatch);

        await controller.create(http.req, http.res, http.next);

        assert.deepEqual(calls.create, [[7, trafficBatch]]);
        assert.equal(http.state.statusCode, 201);
        assert.deepEqual(http.state.body, [traffic, otherTraffic]);
        assert.deepEqual(http.errors, []);
    });

    it("rejects a non-array create payload", async () => {
        const { service, calls } = createService();
        const controller = new CustomerTrafficController(service);
        const http = createHttpMocks(trafficBatch[0]);

        await controller.create(http.req, http.res, http.next);

        assert.equal(http.errors.length, 1);
        assert.ok(http.errors[0] instanceof ApiError);
        assert.equal((http.errors[0] as ApiError).statusCode, 400);
        assert.deepEqual(calls.create, []);
    });

    it("rejects an empty create batch", async () => {
        const { service, calls } = createService();
        const controller = new CustomerTrafficController(service);
        const http = createHttpMocks([]);

        await controller.create(http.req, http.res, http.next);

        assert.equal(http.errors.length, 1);
        assert.ok(http.errors[0] instanceof ApiError);
        assert.deepEqual(calls.create, []);
    });

    it("deletes by ID and responds with status 200", async () => {
        const { service, calls } = createService();
        const controller = new CustomerTrafficController(service);
        const http = createHttpMocks(undefined, { id: "1" });

        await controller.delete(http.req, http.res, http.next);

        assert.deepEqual(calls.delete, [[7, 1]]);
        assert.equal(http.state.statusCode, 200);
        assert.deepEqual(http.errors, []);
    });

    it("returns all traffic rows", async () => {
        const { service, calls } = createService();
        const controller = new CustomerTrafficController(service);
        const http = createHttpMocks();

        await controller.findAll(http.req, http.res, http.next);

        assert.equal(calls.findAll, 1);
        assert.equal(http.state.statusCode, 200);
        assert.deepEqual(http.state.body, [traffic, otherTraffic]);
    });

    it("finds a traffic row by ID", async () => {
        const { service, calls } = createService();
        const controller = new CustomerTrafficController(service);
        const http = createHttpMocks(undefined, { id: "1" });

        await controller.findById(http.req, http.res, http.next);

        assert.deepEqual(calls.findById, [[7, 1]]);
        assert.equal(http.state.statusCode, 200);
        assert.equal(http.state.body, traffic);
    });

    it("rejects an invalid traffic ID without calling the service", async () => {
        const { service, calls } = createService();
        const controller = new CustomerTrafficController(service);
        const http = createHttpMocks(undefined, { id: "0" });

        await controller.findById(http.req, http.res, http.next);

        assert.equal(http.errors.length, 1);
        assert.ok(http.errors[0] instanceof ApiError);
        assert.deepEqual(calls.findById, []);
    });

    it("finds all traffic rows for a valid hour", async () => {
        const { service, calls } = createService();
        const controller = new CustomerTrafficController(service);
        const http = createHttpMocks(undefined, { hour: "8" });

        await controller.findByHour(http.req, http.res, http.next);

        assert.deepEqual(calls.findByHour, [[7, 8]]);
        assert.equal(http.state.statusCode, 200);
        assert.deepEqual(http.state.body, [traffic, otherTraffic]);
    });

    it("rejects an hour outside the supported range", async () => {
        const { service, calls } = createService();
        const controller = new CustomerTrafficController(service);
        const http = createHttpMocks(undefined, { hour: "24" });

        await controller.findByHour(http.req, http.res, http.next);

        assert.equal(http.errors.length, 1);
        assert.ok(http.errors[0] instanceof ApiError);
        assert.deepEqual(calls.findByHour, []);
    });

    it("finds traffic rows for an inclusive day range", async () => {
        const { service, calls } = createService();
        const controller = new CustomerTrafficController(service);
        const http = createHttpMocks(undefined, {
            startDay: "1",
            finalDay: "3",
        });

        await controller.findBetweenDates(http.req, http.res, http.next);

        assert.deepEqual(calls.findBetweenDates, [[7, 1, 3]]);
        assert.equal(http.state.statusCode, 200);
        assert.deepEqual(http.state.body, [traffic, otherTraffic]);
    });

    it("rejects a day outside the DTO range", async () => {
        const { service, calls } = createService();
        const controller = new CustomerTrafficController(service);
        const http = createHttpMocks(undefined, {
            startDay: "0",
            finalDay: "7",
        });

        await controller.findBetweenDates(http.req, http.res, http.next);

        assert.equal(http.errors.length, 1);
        assert.ok(http.errors[0] instanceof ApiError);
        assert.deepEqual(calls.findBetweenDates, []);
    });

    it("passes service errors to the error middleware", async () => {
        const error = new ApiError("Invalid day range", "ValidationError", 400);
        const { service } = createService({ rangeError: error });
        const controller = new CustomerTrafficController(service);
        const http = createHttpMocks(undefined, {
            startDay: "1",
            finalDay: "3",
        });

        await controller.findBetweenDates(http.req, http.res, http.next);

        assert.deepEqual(http.errors, [error]);
        assert.equal(http.state.statusCode, undefined);
    });
});
