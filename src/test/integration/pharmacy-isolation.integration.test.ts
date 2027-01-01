import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import type { Server } from "node:http";
import { authHeaders } from "../helpers/auth.js";
import { signAuthToken } from "../../utils/jwt.js";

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
        .insert({ id: 1, name: "Pharmacy A" })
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
        throw new Error("Test server could not start");
    }
    baseUrl = `http://127.0.0.1:${address.port}`;
});

async function fetchForPharmacy(
    path: string,
    headers: { cookie: string },
    method = "GET",
    body?: unknown,
): Promise<Response> {
    const requestHeaders: Record<string, string> = { ...headers };
    if (body !== undefined) {
        requestHeaders["content-type"] = "application/json";
    }

    return fetch(`${baseUrl}${path}`, {
        method,
        headers: requestHeaders,
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
}

async function assertNotFound(response: Response, route: string) {
    assert.equal(response.status, 404, `${route} should return 404`);
    await response.body?.cancel();
}

async function assertNoPharmacyBData(
    response: Response,
    route: string,
    pharmacyBId: string | number,
) {
    assert.ok(
        response.status === 200 || response.status === 404,
        `${route} should return 200 or 404`,
    );
    if (response.status === 404) {
        await response.body?.cancel();
        return;
    }

    const payload: unknown = await response.json();
    const records: unknown[] = Array.isArray(payload) ? payload : [payload];
    assert.ok(
        records.every(
            (record) =>
                typeof record === "object" &&
                record !== null &&
                "id" in record &&
                String(record.id) !== String(pharmacyBId),
        ),
        `${route} must not include Pharmacy B's data`,
    );
}

async function assertNotFoundOrSuccess(response: Response, route: string) {
    assert.ok(
        response.status === 200 || response.status === 404,
        `${route} should return 200 or 404`,
    );
    await response.body?.cancel();
}

test("isolates every entity route by pharmacy", async () => {
    const [pharmacyB] = await connection("pharmacies")
        .insert({ name: "Pharmacy B" })
        .returning("id");
    if (!pharmacyB) throw new Error("Could not create Pharmacy B");

    const pharmacyAHeaders = authHeaders();
    const pharmacyBHeaders = {
        cookie: `auth_token=${signAuthToken({
            userId: 2,
            pharmacyId: pharmacyB.id,
            role: "owner",
        })}`,
    };
    const employeeId = String(Date.now());
    let taskId: number | undefined;
    let trafficId: number | undefined;
    let weeklyScheduleId: number | undefined;
    let serviceScheduleId: number | undefined;

    try {
        const emptyEmployeeList = await fetchForPharmacy(
            "/api/employees",
            pharmacyBHeaders,
        );
        assert.equal(emptyEmployeeList.status, 200);
        assert.deepEqual(await emptyEmployeeList.json(), []);

        const emptyCustomerTrafficList = await fetchForPharmacy(
            "/api/customer-traffic",
            pharmacyBHeaders,
        );
        assert.equal(emptyCustomerTrafficList.status, 200);
        assert.deepEqual(await emptyCustomerTrafficList.json(), []);

        const employeeResponse = await fetchForPharmacy(
            "/api/employees",
            pharmacyBHeaders,
            "POST",
            { id: employeeId, name: "Pharmacy B Employee", role: "attendant" },
        );
        assert.equal(employeeResponse.status, 201);

        const taskResponse = await fetchForPharmacy(
            "/api/tasks",
            pharmacyBHeaders,
            "POST",
            {
                name: "Pharmacy B task",
                urgency: "4",
                requiredRole: ["attendant"],
                category: "execução",
                expectedDuration: "2",
            },
        );
        assert.equal(taskResponse.status, 201);
        taskId = (await taskResponse.json()).id;

        const trafficResponse = await fetchForPharmacy(
            "/api/customer-traffic",
            pharmacyBHeaders,
            "POST",
            [{ dayOfWeek: 1, hour: 8, customerVolume: 40 }],
        );
        assert.equal(trafficResponse.status, 201);
        trafficId = (await trafficResponse.json())[0].id;

        const weeklyScheduleResponse = await fetchForPharmacy(
            "/api/weekly-schedule",
            pharmacyBHeaders,
            "POST",
            [
                {
                    year: 2026,
                    month: 12,
                    startDay: 1,
                    daysOfWeek: [
                        {
                            id: 1,
                            dayOfWeek: 1,
                            timeSlot: [
                                { id: 1, hour: 8, employeeId: [employeeId] },
                            ],
                        },
                    ],
                },
            ],
        );
        assert.equal(weeklyScheduleResponse.status, 201);
        weeklyScheduleId = (await weeklyScheduleResponse.json())[0].id;

        const serviceScheduleResponse = await fetchForPharmacy(
            "/api/service-schedule",
            pharmacyBHeaders,
            "POST",
            { startDay: 1, finalDay: 1 },
        );
        assert.equal(serviceScheduleResponse.status, 201);
        serviceScheduleId = (await serviceScheduleResponse.json())[0].id;

        if (
            taskId === undefined ||
            trafficId === undefined ||
            weeklyScheduleId === undefined ||
            serviceScheduleId === undefined
        ) {
            throw new Error("Could not create all Pharmacy B entity records");
        }

        const employeeList = await fetchForPharmacy(
            "/api/employees",
            pharmacyAHeaders,
        );
        await assertNoPharmacyBData(
            employeeList,
            "GET /api/employees",
            employeeId,
        );
        await assertNotFound(
            await fetchForPharmacy(
                `/api/employees/${employeeId}`,
                pharmacyAHeaders,
            ),
            "GET /api/employees/:id",
        );
        await assertNotFound(
            await fetchForPharmacy(
                `/api/employees/${employeeId}`,
                pharmacyAHeaders,
                "PATCH",
                { name: "Unauthorized update" },
            ),
            "PATCH /api/employees/:id",
        );
        await assertNotFound(
            await fetchForPharmacy(
                `/api/employees/${employeeId}`,
                pharmacyAHeaders,
                "DELETE",
            ),
            "DELETE /api/employees/:id",
        );

        await assertNoPharmacyBData(
            await fetchForPharmacy("/api/tasks", pharmacyAHeaders),
            "GET /api/tasks",
            taskId,
        );
        await assertNotFound(
            await fetchForPharmacy(`/api/tasks/${taskId}`, pharmacyAHeaders),
            "GET /api/tasks/:id",
        );
        await assertNotFound(
            await fetchForPharmacy(
                `/api/tasks/${taskId}`,
                pharmacyAHeaders,
                "PATCH",
                { isFinished: true },
            ),
            "PATCH /api/tasks/:id",
        );
        await assertNotFound(
            await fetchForPharmacy(
                `/api/tasks/${taskId}`,
                pharmacyAHeaders,
                "DELETE",
            ),
            "DELETE /api/tasks/:id",
        );

        await assertNoPharmacyBData(
            await fetchForPharmacy("/api/customer-traffic", pharmacyAHeaders),
            "GET /api/customer-traffic",
            trafficId,
        );
        await assertNoPharmacyBData(
            await fetchForPharmacy(
                "/api/customer-traffic/hour/8",
                pharmacyAHeaders,
            ),
            "GET /api/customer-traffic/hour/:hour",
            trafficId,
        );
        await assertNoPharmacyBData(
            await fetchForPharmacy(
                "/api/customer-traffic/days/1/1",
                pharmacyAHeaders,
            ),
            "GET /api/customer-traffic/days/:startDay/:finalDay",
            trafficId,
        );
        await assertNotFound(
            await fetchForPharmacy(
                `/api/customer-traffic/${trafficId}`,
                pharmacyAHeaders,
            ),
            "GET /api/customer-traffic/:id",
        );
        await assertNotFound(
            await fetchForPharmacy(
                `/api/customer-traffic/${trafficId}`,
                pharmacyAHeaders,
                "PATCH",
                { customerVolume: 12 },
            ),
            "PATCH /api/customer-traffic/:id",
        );
        await assertNotFound(
            await fetchForPharmacy(
                `/api/customer-traffic/${trafficId}`,
                pharmacyAHeaders,
                "DELETE",
            ),
            "DELETE /api/customer-traffic/:id",
        );

        const weeklyScheduleList = await fetchForPharmacy(
            "/api/weekly-schedule",
            pharmacyAHeaders,
        );
        await assertNoPharmacyBData(
            weeklyScheduleList,
            "GET /api/weekly-schedule",
            weeklyScheduleId,
        );
        await assertNotFound(
            await fetchForPharmacy(
                `/api/weekly-schedule/${weeklyScheduleId}`,
                pharmacyAHeaders,
            ),
            "GET /api/weekly-schedule/:id",
        );
        await assertNotFound(
            await fetchForPharmacy(
                `/api/weekly-schedule/${weeklyScheduleId}`,
                pharmacyAHeaders,
                "DELETE",
            ),
            "DELETE /api/weekly-schedule/:id",
        );

        const serviceScheduleList = await fetchForPharmacy(
            "/api/service-schedule",
            pharmacyAHeaders,
        );
        await assertNoPharmacyBData(
            serviceScheduleList,
            "GET /api/service-schedule",
            serviceScheduleId,
        );
        await assertNoPharmacyBData(
            await fetchForPharmacy(
                "/api/service-schedule/day/1",
                pharmacyAHeaders,
            ),
            "GET /api/service-schedule/day/:day",
            serviceScheduleId,
        );
        await assertNotFound(
            await fetchForPharmacy(
                `/api/service-schedule/${serviceScheduleId}`,
                pharmacyAHeaders,
            ),
            "GET /api/service-schedule/:id",
        );
        await assertNotFound(
            await fetchForPharmacy(
                `/api/service-schedule/${serviceScheduleId}`,
                pharmacyAHeaders,
                "DELETE",
            ),
            "DELETE /api/service-schedule/:id",
        );
        await assertNotFoundOrSuccess(
            await fetchForPharmacy(
                "/api/service-schedule/day/1",
                pharmacyAHeaders,
                "DELETE",
            ),
            "DELETE /api/service-schedule/day/:day",
        );

        const pharmacyBEmployee = await fetchForPharmacy(
            `/api/employees/${employeeId}`,
            pharmacyBHeaders,
        );
        assert.equal(pharmacyBEmployee.status, 200);
        assert.equal((await pharmacyBEmployee.json()).id, employeeId);

        const pharmacyBTask = await fetchForPharmacy(
            `/api/tasks/${taskId}`,
            pharmacyBHeaders,
        );
        assert.equal(pharmacyBTask.status, 200);
        assert.equal((await pharmacyBTask.json()).id, taskId);

        const pharmacyBTraffic = await fetchForPharmacy(
            `/api/customer-traffic/${trafficId}`,
            pharmacyBHeaders,
        );
        assert.equal(pharmacyBTraffic.status, 200);

        const pharmacyBWeeklySchedule = await fetchForPharmacy(
            `/api/weekly-schedule/${weeklyScheduleId}`,
            pharmacyBHeaders,
        );
        assert.equal(pharmacyBWeeklySchedule.status, 200);

        const pharmacyBServiceSchedule = await fetchForPharmacy(
            `/api/service-schedule/${serviceScheduleId}`,
            pharmacyBHeaders,
        );
        assert.equal(pharmacyBServiceSchedule.status, 200);
    } finally {
        for (const table of [
            "service_schedule",
            "weekly_schedule",
            "customer_traffic",
            "tasks",
            "employees",
        ]) {
            await connection(table).where({ pharmacy_id: pharmacyB.id }).del();
        }
        await connection("pharmacies").where({ id: pharmacyB.id }).del();
    }
});

after(async () => {
    const testServer = server;
    try {
        if (testServer?.listening) {
            await new Promise<void>((resolve, reject) => {
                testServer.close((error) => {
                    if (error) reject(error);
                    else resolve();
                });
            });
        }
    } finally {
        await connection.destroy();
    }
});
