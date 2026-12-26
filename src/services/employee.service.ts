import { Employee } from "../entities/Employee.js";
import {
    EmployeeRepository,
    CreateEmployeeDTO,
    UpdateEmployeeDTO,
} from "../repositories/EmployeeRepository.js";
import { ApiError } from "../utils/APIerror.js";

function isIntegerId(id: string): boolean {
    return id.trim() !== "" && Number.isInteger(Number(id));
}

export class EmployeeService {
    constructor(private readonly employeeRepository: EmployeeRepository) {}

    async create(
        pharmacyId: number,
        data: CreateEmployeeDTO,
    ): Promise<Employee> {
        if (!data.name.trim()) {
            throw new ApiError(
                "Employee name is required",
                "ValidationError",
                400,
            );
        }

        if (!data.role.trim()) {
            throw new ApiError(
                "Employee role is required",
                "ValidationError",
                400,
            );
        }

        if (!isIntegerId(data.id)) {
            throw new ApiError(
                "Employee ID must be an integer",
                "ValidationError",
                400,
            );
        }

        return await this.employeeRepository.create(pharmacyId, data);
    }

    async findById(pharmacyId: number, id: string): Promise<Employee | null> {
        if (!isIntegerId(id)) {
            throw new ApiError(
                "Employee ID must be an integer",
                "ValidationError",
                400,
            );
        }

        const employee = await this.employeeRepository.findById(pharmacyId, id);

        if (!employee)
            throw new ApiError("Employee not found", "NotFound", 404);
        return employee;
    }

    async findAll(pharmacyId: number): Promise<Employee[]> {
        return await this.employeeRepository.findAll(pharmacyId);
    }

    async delete(pharmacyId: number, id: string): Promise<void> {
        if (!isIntegerId(id)) {
            throw new ApiError(
                "Employee ID must be an integer",
                "ValidationError",
                400,
            );
        }
        const rowAffected = await this.employeeRepository.delete(
            pharmacyId,
            id,
        );
        if (rowAffected <= 0)
            throw new ApiError("Employee not found", "NotFound", 404);
    }

    async update(
        pharmacyId: number,
        id: string,
        data: UpdateEmployeeDTO,
    ): Promise<Employee> {
        const allowedFields = ["name", "role"];

        if (!data || typeof data !== "object") {
            throw new ApiError(
                "Request body must be an object",
                "ValidationError",
                400,
            );
        }

        const receivedFields = Object.keys(data);

        if (receivedFields.length === 0) {
            throw new ApiError("No fields to update", "ValidationError", 400);
        }

        for (const field of receivedFields) {
            if (!allowedFields.includes(field)) {
                throw new ApiError(
                    `Invalid field ${field}`,
                    "ValidationError",
                    400,
                );
            }
        }

        for (const field of ["name", "role"] as const) {
            if (data[field] !== undefined && typeof data[field] !== "string") {
                throw new ApiError(
                    `${field} must be a string`,
                    "ValidationError",
                    400,
                );
            }
        }

        if (data.name !== undefined && data.name.trim() === "") {
            throw new ApiError(
                "Employee name is required",
                "ValidationError",
                400,
            );
        }

        if (data.role !== undefined && data.role.trim() === "") {
            throw new ApiError(
                "Employee role is required",
                "ValidationError",
                400,
            );
        }

        const updated = await this.employeeRepository.update(
            pharmacyId,
            id,
            data,
        );
        if (!updated) throw new ApiError("Employee not found", "NotFound", 404);
        return updated;
    }
}
