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
    findById(pharmacyId: number, id: string): Promise<Employee | null>;

    findAll(pharmacyId: number): Promise<Employee[]>;

    create(pharmacyId: number, data: CreateEmployeeDTO): Promise<Employee>;

    update(
        pharmacyId: number,
        id: string,
        data: UpdateEmployeeDTO,
    ): Promise<Employee | null>;

    delete(pharmacyId: number, id: string): Promise<number>;
}
