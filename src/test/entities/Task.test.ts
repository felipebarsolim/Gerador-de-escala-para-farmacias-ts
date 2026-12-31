import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { Task } from "../../entities/Task.js";

const taskArguments = [
    1,
    "Conferir estoque",
    "60",
    ["pharmacist", "attendant"] as string[],
    "técnica",
    3,
] as const;

describe("Task", () => {
    it("stores the provided task properties", () => {
        const task = new Task(...taskArguments, true, true);

        assert.equal(task.id, 1);
        assert.equal(task.name, "Conferir estoque");
        assert.equal(task.category, "técnica");
        assert.equal(task.urgency, 3);
        assert.equal(task.expectedDuration, "60");
        assert.deepEqual(task.requiredRole, ["pharmacist", "attendant"]);
        assert.equal(task.isFinished, true);
        assert.equal(task.onGoing, true);
    });

    it("defaults the task state flags to false", () => {
        const task = new Task(...taskArguments);

        assert.equal(task.isFinished, false);
        assert.equal(task.onGoing, false);
    });
});
