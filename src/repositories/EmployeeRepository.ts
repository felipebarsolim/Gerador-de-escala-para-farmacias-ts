import { Employee } from "../entities/Employee.js";

export interface CreateEmployeeDTO {
    name: string;
    role: string;
    id: string;
}

export interface EmployeeRepository {
    /**
     * find employee by your id
     * @param id
     */
    findById(id: string): Promise<Employee | null>;

    /**
     * returns all employees saved
     */
    findAll(): Promise<Employee[]>;

    /**
     * creates a new employee
     * @param data
     */
    create(data: CreateEmployeeDTO): Promise<Employee>;

    //update() implements later

    /**
     * delete employee from database by id
     * @param id
     */
    delete(id: string): Promise<number>;
}
