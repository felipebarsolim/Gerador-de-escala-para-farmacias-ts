import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { Employee } from "../../entities/Employee.js";
import type {
    CreateEmployeeDTO,
    EmployeeRepository,
    UpdateEmployeeDTO,
} from "../../repositories/EmployeeRepository.js";
import { EmployeeService } from "../../services/employee.service.js";
import { ApiError } from "../../utils/APIerror.js";

const employee = new Employee("123", "Alex", "pharmacist", []);
const validData: CreateEmployeeDTO = {
    id: employee.id,
    name: employee.name,
    role: employee.role,
};

function createRepository(
    findByIdResult: Employee | null = employee,
    findAllResult: Employee[] = [employee],
) {
    const calls = {
        create: [] as Array<[number, CreateEmployeeDTO]>,
        findById: [] as Array<[number, string]>,
        findAll: 0,
        delete: [] as Array<[number, string]>,
        update: [] as Array<[number, string, UpdateEmployeeDTO]>,
    };

    const repository: EmployeeRepository = {
        async create(pharmacyId, data) {
            calls.create.push([pharmacyId, data]);
            return employee;
        },
        async findById(pharmacyId, id) {
            calls.findById.push([pharmacyId, id]);
            return findByIdResult;
        },
        async findAll() {
            calls.findAll++;
            return findAllResult;
        },
        async delete(pharmacyId, id) {
            calls.delete.push([pharmacyId, id]);
            return 1;
        },
        async update(pharmacyId, id, data: UpdateEmployeeDTO) {
            calls.update.push([pharmacyId, id, data]);
            return employee;
        },
    };

    return { repository, calls };
}

async function assertValidationError(
    action: Promise<unknown>,
    message: string,
): Promise<void> {
    await assert.rejects(action, (error: unknown) => {
        assert.ok(error instanceof ApiError);
        assert.equal(error.message, message);
        assert.equal(error.type, "ValidationError");
        assert.equal(error.statusCode, 400);
        return true;
    });
}

describe("EmployeeService", () => {
    describe("create", () => {
        it("delegates valid employee data to the repository", async () => {
            const { repository, calls } = createRepository();
            const service = new EmployeeService(repository);

            assert.equal(await service.create(7, validData), employee);
            assert.deepEqual(calls.create, [[7, validData]]);
        });

        const invalidInputs: Array<[string, CreateEmployeeDTO, string]> = [
            [
                "a blank name",
                { ...validData, name: "   " },
                "Employee name is required",
            ],
            [
                "a blank role",
                { ...validData, role: "   " },
                "Employee role is required",
            ],
            [
                "an empty ID",
                { ...validData, id: "" },
                "Employee ID must be an integer",
            ],
            [
                "a non-integer ID",
                { ...validData, id: "abc" },
                "Employee ID must be an integer",
            ],
            [
                "a fractional ID",
                { ...validData, id: "1.5" },
                "Employee ID must be an integer",
            ],
        ];

        for (const [description, data, message] of invalidInputs) {
            it(`rejects ${description}`, async () => {
                const { repository, calls } = createRepository();
                const service = new EmployeeService(repository);

                await assertValidationError(service.create(7, data), message);
                assert.equal(calls.create.length, 0);
            });
        }
    });

    describe("findById", () => {
        it("returns the matching employee and delegates the ID", async () => {
            const { repository, calls } = createRepository();
            const service = new EmployeeService(repository);

            assert.equal(await service.findById(7, "123"), employee);
            assert.deepEqual(calls.findById, [[7, "123"]]);
        });

        it("throws a not found error when the employee does not exist", async () => {
            const { repository } = createRepository(null);
            const service = new EmployeeService(repository);

            await assert.rejects(
                service.findById(7, "123"),
                (error: unknown) => {
                    assert.ok(error instanceof ApiError);
                    assert.equal(error.message, "Employee not found");
                    assert.equal(error.type, "NotFound");
                    assert.equal(error.statusCode, 404);
                    return true;
                },
            );
        });

        it("rejects an invalid ID without querying the repository", async () => {
            const { repository, calls } = createRepository();
            const service = new EmployeeService(repository);

            await assertValidationError(
                service.findById(7, "not-an-integer"),
                "Employee ID must be an integer",
            );
            assert.deepEqual(calls.findById, []);
        });
    });

    describe("findAll", () => {
        it("returns all employees from the repository", async () => {
            const { repository, calls } = createRepository();
            const service = new EmployeeService(repository);

            assert.deepEqual(await service.findAll(7), [employee]);
            assert.equal(calls.findAll, 1);
        });

        it("returns an empty list when no employees exist", async () => {
            const { repository } = createRepository(employee, []);
            const service = new EmployeeService(repository);

            assert.deepEqual(await service.findAll(7), []);
        });
    });

    describe("delete", () => {
        it("delegates a valid ID to the repository", async () => {
            const { repository, calls } = createRepository();
            const service = new EmployeeService(repository);

            await service.delete(7, "123");
            assert.deepEqual(calls.delete, [[7, "123"]]);
        });

        it("rejects an invalid ID without deleting", async () => {
            const { repository, calls } = createRepository();
            const service = new EmployeeService(repository);

            await assertValidationError(
                service.delete(7, "1.5"),
                "Employee ID must be an integer",
            );
            assert.deepEqual(calls.delete, []);
        });
    });
});
