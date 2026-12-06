import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { Task } from "../../src/entities/Task.js";

const taskArguments = [
    "task-1",
    "Conferir estoque",
    "técnica",
    3,
    60,
    "pharmacist",
] as const;

describe("Task", () => {
    it("stores the provided task properties", () => {
        const task = new Task(...taskArguments, true, true);

        assert.equal(task.id, "task-1");
        assert.equal(task.name, "Conferir estoque");
        assert.equal(task.category, "técnica");
        assert.equal(task.urgency, 3);
        assert.equal(task.expectedDuration, 60);
        assert.equal(task.requiredRole, "pharmacist");
        assert.equal(task.isFinished, true);
        assert.equal(task.onGoing, true);
    });

    it("defaults the task state flags to false", () => {
        const task = new Task(...taskArguments);

        assert.equal(task.isFinished, false);
        assert.equal(task.onGoing, false);
    });
});
