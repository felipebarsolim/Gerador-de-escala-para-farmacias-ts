import { Employee } from "../entities/Employee.js";
import {
    EmployeeRepository,
    CreateEmployeeDTO,
} from "../repositories/EmployeeRepository.js";
import { ApiError } from "../utils/APIerror.js";

export class EmployeeService {
    constructor(private readonly employeeRepository: EmployeeRepository) {}

    async create(data: CreateEmployeeDTO): Promise<Employee> {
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

        return this.employeeRepository.create(data);
    }
}
