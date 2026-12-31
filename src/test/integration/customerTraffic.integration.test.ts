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

test("update customer traffic via PATCH and reads id back by id", async () => {
    const customerTrafficData = [
        {
            dayOfWeek: 1,
            hour: 7,
            customerVolume: 30,
        },
        {
            dayOfWeek: 2,
            hour: 7,
            customerVolume: 18,
        },
    ];

    const createResponse = await fetch(`${baseUrl}/api/customer-traffic`, {
        method: "POST",
        headers: {
            "content-type": "application/json",
            ...authHeaders(),
        },
        body: JSON.stringify(customerTrafficData),
    });

    assert.equal(createResponse.status, 201);

    const createdCustomerTraffics = await createResponse.json();
    assert.equal(createdCustomerTraffics.length, 2);
    const createdCustomerTraffic = createdCustomerTraffics[0];

    const patched = await patchJson(
        `/api/customer-traffic/${createdCustomerTraffic.id}`,
        {
            customerVolume: 40,
        },
    );

    assert.equal(patched.status, 200);
    assert.equal(patched.body.customerVolume, 40);

    const getResponse = await fetch(
        `${baseUrl}/api/customer-traffic/${createdCustomerTraffic.id}`,
        { headers: authHeaders() },
    );

    assert.equal(getResponse.status, 200);
    const fetchedCustomerTraffic = await getResponse.json();
    assert.equal(fetchedCustomerTraffic.customerVolume, 40);

    const notFound = await patchJson("/api/customer-traffic/999999", {
        customerVolume: 40,
    });
    assert.equal(notFound.status, 404);

    const invalid = await patchJson(
        `/api/customer-traffic/${createdCustomerTraffic.id}`,
        {
            notExistingField: true,
        },
    );
    assert.equal(invalid.status, 400);

    const wrongType = await patchJson(
        `/api/customer-traffic/${createdCustomerTraffic.id}`,
        {
            customerVolume: "40",
        },
    );
    assert.equal(wrongType.status, 400);

    for (const traffic of createdCustomerTraffics) {
        const deleteResponse = await fetch(
            `${baseUrl}/api/customer-traffic/${traffic.id}`,
            { method: "DELETE", headers: authHeaders() },
        );
        assert.equal(deleteResponse.status, 200);
    }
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
