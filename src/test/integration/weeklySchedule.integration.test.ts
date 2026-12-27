import assert from "node:assert/strict";
import { after, before, test } from "node:test";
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
    await connection("pharmacies")
        .insert({ id: 1, name: "Integration Test Pharmacy" })
        .onConflict("id")
        .ignore();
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

test("finds a weekly schedule by ID", async () => {
    const emptySchedulesResponse = await fetch(
        `${baseUrl}/api/weekly-schedule`,
        { headers: authHeaders() },
    );
    assert.equal(emptySchedulesResponse.status, 200);
    assert.deepEqual(await emptySchedulesResponse.json(), []);

    const employeeId = String(Date.now());
    const employeeResponse = await fetch(`${baseUrl}/api/employees`, {
        method: "POST",
        headers: {
            "content-type": "application/json",
            ...authHeaders(),
        },
        body: JSON.stringify({
            id: employeeId,
            name: "Weekly Schedule Integration Employee",
            role: "attendant",
        }),
    });

    assert.equal(employeeResponse.status, 201);

    const weeklyScheduleData = [
        {
            month: 12,
            startDay: 1,
            daysOfWeek: [
                {
                    id: 1,
                    dayOfWeek: 1,
                    timeSlot: [
                        {
                            id: 1,
                            hour: 8,
                            employeeId: [employeeId],
                        },
                    ],
                },
            ],
        },
    ];
    const createResponse = await fetch(`${baseUrl}/api/weekly-schedule`, {
        method: "POST",
        headers: {
            "content-type": "application/json",
            ...authHeaders(),
        },
        body: JSON.stringify(weeklyScheduleData),
    });

    assert.equal(createResponse.status, 201);
    const [createdSchedule] = await createResponse.json();

    const findResponse = await fetch(
        `${baseUrl}/api/weekly-schedule/${createdSchedule.id}`,
        { headers: authHeaders() },
    );
    assert.equal(findResponse.status, 200);
    assert.deepEqual(await findResponse.json(), createdSchedule);

    const replacementPayload = [
        {
            month: 12,
            startDay: 3,
            daysOfWeek: [
                {
                    id: 2,
                    dayOfWeek: 2,
                    timeSlot: [
                        {
                            id: 2,
                            hour: 9,
                            employeeId: [employeeId],
                        },
                    ],
                },
            ],
        },
    ];
    const replacementResponse = await fetch(`${baseUrl}/api/weekly-schedule`, {
        method: "POST",
        headers: {
            "content-type": "application/json",
            ...authHeaders(),
        },
        body: JSON.stringify(replacementPayload),
    });

    assert.equal(replacementResponse.status, 201);
    const [replacedSchedule] = await replacementResponse.json();
    assert.equal(replacedSchedule.id, createdSchedule.id);
    assert.equal(replacedSchedule.startDay, 3);
    assert.deepEqual(replacedSchedule.daysOfWeek, [
        {
            id: 2,
            dayOfWeek: 2,
            timeSlot: [{ id: 2, hour: 9, employeeId: [employeeId] }],
        },
    ]);

    const allSchedulesResponse = await fetch(`${baseUrl}/api/weekly-schedule`, {
        headers: authHeaders(),
    });
    assert.equal(allSchedulesResponse.status, 200);
    const allSchedules = (await allSchedulesResponse.json()) as Array<{
        month: number;
        startDay: number;
    }>;
    assert.equal(allSchedules.length, 1);

    const missingResponse = await fetch(
        `${baseUrl}/api/weekly-schedule/999999`,
        { headers: authHeaders() },
    );
    assert.equal(missingResponse.status, 404);
    assert.equal(
        (await missingResponse.json()).message,
        "Weekly schedule not found",
    );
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
