import { Employee } from "../entities/Employee.js";

export interface CreateEmployeeDTO {
    name: string;
    role: string;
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

    /**
     * save employee data in database
     * @param employee
     */
    save(employee: Employee): Promise<void>;

    //update() implements later

    /**
     * delete employee from database by id
     * @param id
     */
    delete(id: string): Promise<void>;
}
