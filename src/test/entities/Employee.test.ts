import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { Employee, type IDailySchedule } from "../../entities/Employee.js";

const dateAt = (hour: number, minute = 0): Date =>
    new Date(2026, 5, 15, hour, minute);

const scheduleFor = (date: Date, entry = 8, exit = 17): IDailySchedule[] => [
    { day: date.getDay(), entry, exit },
];

describe("Employee", () => {
    describe("constructor", () => {
        it("stores employee data and defaults isWorking to false", () => {
            const weeklySchedule = [{ day: 1, entry: 8, exit: 17 }];
            const employee = new Employee(
                "employee-1",
                "Alex",
                "pharmacist",
                weeklySchedule,
            );

            assert.equal(employee.id, "employee-1");
            assert.equal(employee.name, "Alex");
            assert.equal(employee.role, "pharmacist");
            assert.equal(employee.weeklySchedule, weeklySchedule);
            assert.equal(employee.isWorking, false);
        });

        it("preserves an explicitly provided isWorking value", () => {
            const employee = new Employee(
                "employee-1",
                "Alex",
                "pharmacist",
                [],
                true,
            );

            assert.equal(employee.isWorking, true);
        });
    });

    describe("isAvailableAt", () => {
        it("returns true during a scheduled shift, including its start", () => {
            const start = dateAt(8);
            const employee = new Employee(
                "employee-1",
                "Alex",
                "pharmacist",
                scheduleFor(start),
            );

            assert.equal(employee.isAvailableAt(start), true);
            assert.equal(employee.isAvailableAt(dateAt(12)), true);
            assert.equal(employee.isAvailableAt(dateAt(16, 59)), true);
        });

        it("returns false before a shift and at or after its exit time", () => {
            const start = dateAt(8);
            const employee = new Employee(
                "employee-1",
                "Alex",
                "pharmacist",
                scheduleFor(start),
            );

            assert.equal(employee.isAvailableAt(dateAt(7, 59)), false);
            assert.equal(employee.isAvailableAt(dateAt(17)), false);
            assert.equal(employee.isAvailableAt(dateAt(17, 1)), false);
        });

        it("supports fractional-hour boundaries", () => {
            const start = dateAt(8);
            const employee = new Employee(
                "employee-1",
                "Alex",
                "pharmacist",
                scheduleFor(start, 8.5, 17.25),
            );

            assert.equal(employee.isAvailableAt(dateAt(8, 29)), false);
            assert.equal(employee.isAvailableAt(dateAt(8, 30)), true);
            assert.equal(employee.isAvailableAt(dateAt(17, 14)), true);
            assert.equal(employee.isAvailableAt(dateAt(17, 15)), false);
        });

        it("returns false when the employee has no shift that day", () => {
            const currentTime = dateAt(10);
            const otherDay = (currentTime.getDay() + 1) % 7;
            const employee = new Employee("employee-1", "Alex", "pharmacist", [
                { day: otherDay, entry: 8, exit: 17 },
            ]);

            assert.equal(employee.isAvailableAt(currentTime), false);
        });

        it("checks multiple shifts scheduled on the same day", () => {
            const currentTime = dateAt(15);
            const day = currentTime.getDay();
            const employee = new Employee("employee-1", "Alex", "pharmacist", [
                { day, entry: 8, exit: 12 },
                { day, entry: 14, exit: 18 },
            ]);

            assert.equal(employee.isAvailableAt(currentTime), true);
            assert.equal(employee.isAvailableAt(dateAt(13)), false);
        });

        it("returns false for an invalid Date", () => {
            const employee = new Employee("employee-1", "Alex", "pharmacist", [
                { day: 1, entry: 8, exit: 17 },
            ]);

            assert.equal(employee.isAvailableAt(new Date(Number.NaN)), false);
        });
    });

    describe("canPerformRole", () => {
        it("allows an exact role match", () => {
            const employee = new Employee(
                "employee-1",
                "Alex",
                "pharmacist",
                [],
            );

            assert.equal(employee.canPerformRole(["pharmacist"]), true);
        });

        it("rejects a role mismatch", () => {
            const employee = new Employee(
                "employee-1",
                "Alex",
                "attendant",
                [],
            );

            assert.equal(
                employee.canPerformRole(["pharmacist", "manager"]),
                false,
            );
        });

        it("allows a manager to perform any requested role", () => {
            const manager = new Employee("employee-1", "Alex", "manager", []);

            assert.equal(manager.canPerformRole(["pharmacist"]), true);
            assert.equal(manager.canPerformRole(["attendant"]), true);
        });

        it("compares roles case-sensitively", () => {
            const employee = new Employee(
                "employee-1",
                "Alex",
                "Pharmacist",
                [],
            );

            assert.equal(employee.canPerformRole(["pharmacist"]), false);
        });

        it("matches an employee against any required role", () => {
            const employee = new Employee(
                "employee-1",
                "Alex",
                "attendant",
                [],
            );

            assert.equal(
                employee.canPerformRole(["pharmacist", "attendant"]),
                true,
            );
        });
    });
});
