import assert from "node:assert/strict";
import { after, before, beforeEach, test } from "node:test";
import type { Server } from "node:http";
import { authHeaders } from "../helpers/auth.js";

process.env.KNEX_ENV = "test";
process.env.LOG_LEVEL = "silent";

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

beforeEach(async () => {
    await connection.transaction(async (trx) => {
        await trx("tasks").delete();
        await trx("employees").delete();
        await trx("pharmacies").delete();
        await trx("pharmacies").insert({
            id: 1,
            name: "Integration Test Pharmacy",
        });
    });
});

async function postJson(
    path: string,
    body: unknown,
    extraHeaders: Record<string, string> = {},
) {
    const response = await fetch(`${baseUrl}${path}`, {
        method: "POST",
        headers: {
            "content-type": "application/json",
            ...extraHeaders,
        },
        body: JSON.stringify(body),
    });
    return {
        status: response.status,
        body: await response.json(),
        headers: response.headers,
    };
}

async function patchJson(path: string, body: unknown) {
    const response = await fetch(`${baseUrl}${path}`, {
        method: "PATCH",
        headers: {
            "content-type": "application/json",
            ...authHeaders(),
        },
        body: JSON.stringify(body),
    });
    return { status: response.status, body: await response.json() };
}

test("create two employees with same id returns 409 conflict", async () => {
    const accessCookie = authHeaders();
    const employee1 = await postJson(
        "/api/employees",
        {
            id: "9999",
            name: "teste",
            role: "teste",
        },
        { cookie: accessCookie.cookie },
    );
    assert.equal(employee1.status, 201);
    const employee2 = await postJson(
        "/api/employees",
        {
            id: "9999",
            name: "teste",
            role: "teste",
        },
        { cookie: accessCookie.cookie },
    );
    assert.equal(employee2.status, 409);
});

test("serves API requests and returns not found for unknown routes", async () => {
    const response = await fetch(`${baseUrl}/api/not-a-route`, {
        headers: authHeaders(),
    });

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
        headers: {
            "content-type": "application/json",
            ...authHeaders(),
        },
        body: JSON.stringify(employeeData),
    });

    assert.equal(createResponse.status, 201);
    const createdEmployee = await createResponse.json();
    assert.deepEqual(createdEmployee, {
        ...employeeData,
        weeklySchedule: [],
        isWorking: false,
    });

    const listResponse = await fetch(`${baseUrl}/api/employees`, {
        headers: authHeaders(),
    });
    assert.equal(listResponse.status, 200);
    assert.deepEqual(await listResponse.json(), [createdEmployee]);

    const findResponse = await fetch(
        `${baseUrl}/api/employees/${employeeData.id}`,
        { headers: authHeaders() },
    );
    assert.equal(findResponse.status, 200);
    assert.deepEqual(await findResponse.json(), createdEmployee);

    const deleteResponse = await fetch(
        `${baseUrl}/api/employees/${employeeData.id}`,
        { method: "DELETE", headers: authHeaders() },
    );
    assert.equal(deleteResponse.status, 200);

    const missingResponse = await fetch(
        `${baseUrl}/api/employees/${employeeData.id}`,
        { headers: authHeaders() },
    );
    assert.equal(missingResponse.status, 404);
    assert.equal((await missingResponse.json()).message, "Employee not found");
});

test("wires task routes through the service and SQLite repository", async () => {
    const taskData = {
        name: "Integration task",
        urgency: "4",
        requiredRole: ["attendant", "pharmacist"],
        category: "execução",
        expectedDuration: "2",
    };
    const createResponse = await fetch(`${baseUrl}/api/tasks`, {
        method: "POST",
        headers: {
            "content-type": "application/json",
            ...authHeaders(),
        },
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

    const listResponse = await fetch(`${baseUrl}/api/tasks`, {
        headers: authHeaders(),
    });
    assert.equal(listResponse.status, 200);
    assert.deepEqual(await listResponse.json(), [createdTask]);

    const deleteResponse = await fetch(
        `${baseUrl}/api/tasks/${createdTask.id}`,
        { method: "DELETE", headers: authHeaders() },
    );
    assert.equal(deleteResponse.status, 200);

    const emptyListResponse = await fetch(`${baseUrl}/api/tasks`, {
        headers: authHeaders(),
    });
    assert.equal(emptyListResponse.status, 200);
    assert.deepEqual(await emptyListResponse.json(), []);
});

test("updates a task via PATCH and reads id back by id", async () => {
    const taskData = {
        name: "Patch task",
        urgency: "2",
        requiredRole: ["attendant"],
        category: "execução",
        expectedDuration: "1",
    };

    const createResponse = await fetch(`${baseUrl}/api/tasks`, {
        method: "POST",
        headers: {
            "content-type": "application/json",
            ...authHeaders(),
        },
        body: JSON.stringify(taskData),
    });

    assert.equal(createResponse.status, 201);

    const createdTask = await createResponse.json();

    const patched = await patchJson(`/api/tasks/${createdTask.id}`, {
        isFinished: true,
        requiredRole: ["cashier", "attendant"],
    });

    assert.equal(patched.status, 200);
    assert.equal(patched.body.isFinished, true);
    assert.equal(patched.body.name, taskData.name);
    assert.deepEqual(patched.body.requiredRole, ["cashier", "attendant"]);

    //persist confirm
    const getResponse = await fetch(`${baseUrl}/api/tasks/${createdTask.id}`, {
        headers: authHeaders(),
    });
    assert.equal(getResponse.status, 200);
    const fetchedEmployees = await getResponse.json();
    assert.equal(fetchedEmployees.isFinished, true);
    assert.deepEqual(fetchedEmployees.requiredRole, ["cashier", "attendant"]);

    const notfound = await patchJson(`/api/tasks/999999`, {
        isFinished: true,
    });
    assert.equal(notfound.status, 404);

    const invalid = await patchJson(`/api/tasks/${createdTask.id}`, {
        notExistingField: true,
    });
    assert.equal(invalid.status, 400);

    const wrongType = await patchJson(`/api/tasks/${createdTask.id}`, {
        name: 123,
    });
    assert.equal(wrongType.status, 400);

    const deleteResponse = await fetch(
        `${baseUrl}/api/tasks/${createdTask.id}`,
        { method: "DELETE", headers: authHeaders() },
    );

    assert.equal(deleteResponse.status, 200);
});

test("updates a employee via PATCH and reads id back by id", async () => {
    const employeeData = {
        name: "before",
        role: "manager",
        id: "10009",
    };

    const createResponse = await fetch(`${baseUrl}/api/employees`, {
        method: "POST",
        headers: {
            "content-type": "application/json",
            ...authHeaders(),
        },
        body: JSON.stringify(employeeData),
    });

    assert.equal(createResponse.status, 201);

    const createdEmployee = await createResponse.json();

    const patched = await patchJson(`/api/employees/${createdEmployee.id}`, {
        name: "after",
    });

    assert.equal(patched.status, 200);
    assert.equal(patched.body.role, employeeData.role);
    assert.equal(patched.body.name, "after");

    const getResponse = await fetch(
        `${baseUrl}/api/employees/${createdEmployee.id}`,
        { headers: authHeaders() },
    );
    assert.equal(getResponse.status, 200);
    const fetchedEmployees = await getResponse.json();
    assert.equal(fetchedEmployees.name, "after");

    const notfound = await patchJson(`/api/employees/999999`, {
        name: "after",
    });
    assert.equal(notfound.status, 404);

    const invalid = await patchJson(`/api/employees/${createdEmployee.id}`, {
        notExistingField: true,
    });
    assert.equal(invalid.status, 400);

    const wrongType = await patchJson(`/api/employees/${createdEmployee.id}`, {
        name: 123,
    });
    assert.equal(wrongType.status, 400);

    const deleteResponse = await fetch(
        `${baseUrl}/api/employees/${createdEmployee.id}`,
        { method: "DELETE", headers: authHeaders() },
    );

    assert.equal(deleteResponse.status, 200);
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
