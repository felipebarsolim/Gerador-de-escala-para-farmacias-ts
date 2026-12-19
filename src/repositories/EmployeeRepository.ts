import { Employee } from "../entities/Employee.js";

export interface CreateEmployeeDTO {
    name: string;
    role: string;
    id: string;
}

export interface UpdateEmployeeDTO {
    name?: string;
    role?: string;
}

export interface EmployeeRepository {
    findById(id: string): Promise<Employee | null>;

    findAll(): Promise<Employee[]>;

    create(data: CreateEmployeeDTO): Promise<Employee>;

    update(id: string, data: UpdateEmployeeDTO): Promise<Employee | null>;

    delete(id: string): Promise<number>;
}
