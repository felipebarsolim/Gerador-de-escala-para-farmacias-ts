import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import type { Server } from "node:http";

process.env.KNEX_ENV = "test";

const { default: app } = await import("../../app.js");
const { default: connection } =
    await import("../../databases/better-sqlite/connection.js");

let server: Server | undefined;
let baseUrl: string;

before(async () => {
    await connection.migrate.latest();
    const testServer = app.listen(0);
    server = testServer;
    await new Promise<void>((resolve, reject) => {
        testServer.once("error", reject);
        testServer.once("listening", resolve);
    });

    const address = testServer.address();
    if (!address || typeof address === "string") {
        throw new Error("Test server can not to start");
    }
    baseUrl = `http://127.0.0.1:${address.port}`;
});

test("serves API requests and returns not found for unknown routes", async () => {
    const response = await fetch(`${baseUrl}/api/not-a-route`);

    assert.equal(response.status, 404);
    assert.equal((await response.json()).type, "NotFoundError");
});

test("wires employee routes through the service and SQLite repository", async () => {
    const employeeData = {
        id: "90001",
        name: "Integration Employee",
        role: "attendant",
    };
    const createResponse = await fetch(`${baseUrl}/api/employees`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(employeeData),
    });

    assert.equal(createResponse.status, 201);
    const createdEmployee = await createResponse.json();
    assert.deepEqual(createdEmployee, {
        ...employeeData,
        weeklySchedule: [],
        isWorking: false,
    });

    const listResponse = await fetch(`${baseUrl}/api/employees`);
    assert.equal(listResponse.status, 200);
    assert.deepEqual(await listResponse.json(), [createdEmployee]);

    const findResponse = await fetch(
        `${baseUrl}/api/employees/${employeeData.id}`,
    );
    assert.equal(findResponse.status, 200);
    assert.deepEqual(await findResponse.json(), createdEmployee);

    const deleteResponse = await fetch(
        `${baseUrl}/api/employees/${employeeData.id}`,
        { method: "DELETE" },
    );
    assert.equal(deleteResponse.status, 200);

    const missingResponse = await fetch(
        `${baseUrl}/api/employees/${employeeData.id}`,
    );
    assert.equal(missingResponse.status, 404);
    assert.equal((await missingResponse.json()).message, "Employee not found");
});

test("wires task routes through the service and SQLite repository", async () => {
    const taskData = {
        name: "Integration task",
        urgency: "4",
        requiredRole: "attendant",
        category: "execução",
        expectedDuration: "2",
    };
    const createResponse = await fetch(`${baseUrl}/api/tasks`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(taskData),
    });

    assert.equal(createResponse.status, 201);
    const createdTask = await createResponse.json();
    assert.equal(typeof createdTask.id, "number");
    assert.deepEqual(createdTask, {
        id: createdTask.id,
        ...taskData,
        urgency: taskData.urgency,
        isFinished: false,
        onGoing: false,
    });

    const listResponse = await fetch(`${baseUrl}/api/tasks`);
    assert.equal(listResponse.status, 200);
    assert.deepEqual(await listResponse.json(), [createdTask]);

    const deleteResponse = await fetch(
        `${baseUrl}/api/tasks/${createdTask.id}`,
        { method: "DELETE" },
    );
    assert.equal(deleteResponse.status, 200);

    const emptyListResponse = await fetch(`${baseUrl}/api/tasks`);
    assert.equal(emptyListResponse.status, 404);
    assert.equal((await emptyListResponse.json()).type, "NotFound");
});

after(async () => {
    const testServer = server;
    try {
        if (testServer?.listening) {
            await new Promise<void>((resolve, reject) => {
                testServer.close((error) => {
                    if (error) {
                        reject(error);
                    } else {
                        resolve();
                    }
                });
            });
        }
    } finally {
        await connection.destroy();
    }
});
