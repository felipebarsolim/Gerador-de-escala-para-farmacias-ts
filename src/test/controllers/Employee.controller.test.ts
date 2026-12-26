import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { Employee } from "../../entities/Employee.js";
import type { CreateEmployeeDTO } from "../../repositories/EmployeeRepository.js";
import { EmployeeController } from "../../controllers/Employee.controller.js";
import type { EmployeeService } from "../../services/employee.service.js";
import { ApiError } from "../../utils/APIerror.js";
import { createHttpMocks } from "../helpers/httpMocks.js";

const employee = new Employee("123", "Alex", "pharmacist", []);
const employeeBody: CreateEmployeeDTO = {
    id: employee.id,
    name: employee.name,
    role: employee.role,
};

function createService() {
    const calls = {
        create: [] as Array<[number, CreateEmployeeDTO]>,
        findAll: 0,
        findById: [] as Array<[number, string]>,
        delete: [] as Array<[number, string]>,
    };
    const service = {
        async create(pharmacyId: number, data: CreateEmployeeDTO) {
            calls.create.push([pharmacyId, data]);
            return employee;
        },
        async findAll() {
            calls.findAll++;
            return [employee];
        },
        async findById(pharmacyId: number, id: string) {
            calls.findById.push([pharmacyId, id]);
            return employee;
        },
        async delete(pharmacyId: number, id: string) {
            calls.delete.push([pharmacyId, id]);
        },
    } as unknown as EmployeeService;

    return { service, calls };
}

describe("EmployeeController", () => {
    it("creates an employee and responds with 201", async () => {
        const { service, calls } = createService();
        const controller = new EmployeeController(service);
        const http = createHttpMocks(employeeBody);

        await controller.create(http.req, http.res, http.next);

        assert.deepEqual(calls.create, [[7, employeeBody]]);
        assert.equal(http.state.statusCode, 201);
        assert.equal(http.state.body, employee);
        assert.deepEqual(http.errors, []);
    });

    it("returns all employees with status 200", async () => {
        const { service, calls } = createService();
        const controller = new EmployeeController(service);
        const http = createHttpMocks();

        await controller.findAll(http.req, http.res, http.next);

        assert.equal(calls.findAll, 1);
        assert.equal(http.state.statusCode, 200);
        assert.deepEqual(http.state.body, [employee]);
    });

    it("finds an employee by ID", async () => {
        const { service, calls } = createService();
        const controller = new EmployeeController(service);
        const http = createHttpMocks(undefined, { id: "123" });

        await controller.findById(http.req, http.res, http.next);

        assert.deepEqual(calls.findById, [[7, "123"]]);
        assert.equal(http.state.statusCode, 200);
        assert.equal(http.state.body, employee);
    });

    it("rejects a missing ID without calling the service", async () => {
        const { service, calls } = createService();
        const controller = new EmployeeController(service);
        const http = createHttpMocks(undefined, { id: "" });

        await controller.findById(http.req, http.res, http.next);

        assert.equal(http.errors.length, 1);
        assert.ok(http.errors[0] instanceof ApiError);
        assert.equal((http.errors[0] as ApiError).statusCode, 400);
        assert.deepEqual(calls.findById, []);
    });

    it("deletes an employee by ID", async () => {
        const { service, calls } = createService();
        const controller = new EmployeeController(service);
        const http = createHttpMocks(undefined, { id: "123" });

        await controller.delete(http.req, http.res, http.next);

        assert.deepEqual(calls.delete, [[7, "123"]]);
        assert.equal(http.state.statusCode, 200);
        assert.deepEqual(http.errors, []);
    });
});
