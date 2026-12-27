import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import type { Server } from "node:http";

process.env.KNEX_ENV = "test";
process.env.LOG_LEVEL = "silent";
process.env.JWT_SECRET = "integration-test-jwt-secret-at-least-32";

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
        throw new Error("test server can not to start");
    }
    baseUrl = `http://127.0.0.1:${address.port}`;
});

test("response carries a non empty X-Request-id header", async () => {
    const response = await fetch(`${baseUrl}/api/employees`);
    const requestId = response.headers.get("x-request-id");
    assert.ok(requestId, "x-requestId header missing");
    assert.ok(requestId.length > 0);
});

test("response carries two differents requestId header", async () => {
    const response1 = await fetch(`${baseUrl}/api/employees`);
    const response2 = await fetch(`${baseUrl}/api/employees`);

    const requestId1 = response1.headers.get("x-request-id");
    const requestId2 = response2.headers.get("x-request-id");

    assert.notEqual(requestId1, requestId2);
});

test("password never appears on response", async () => {
    const response = await fetch(`${baseUrl}/api/auth/login`, {
        method: "POST",
        headers: {
            "content-type": "application/json",
        },
        body: JSON.stringify({
            email: "notexistingemail@example.com",
            password: "super-secret-password-1234",
        }),
    });

    const user = await response.text();

    assert.equal(response.status, 401);
    assert.ok(
        !user.includes("super-secret-password-1234"),
        "passowrd leaked in response",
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
