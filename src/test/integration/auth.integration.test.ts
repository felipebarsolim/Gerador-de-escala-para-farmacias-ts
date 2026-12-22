import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, test } from "node:test";
import type { Server } from "node:http";

process.env.KNEX_ENV = "test";

const adminEmail =
    process.env.ADMIN_EMAIL?.trim().toLowerCase() ||
    `auth-integration-${randomUUID()}@example.test`;
const adminPassword = process.env.ADMIN_PASSWORD || randomUUID();
const pharmacyName =
    process.env.ADMIN_PHARMACY_NAME?.trim() ||
    `Auth Integration Pharmacy ${randomUUID()}`;
process.env.ADMIN_EMAIL = adminEmail;
process.env.ADMIN_PASSWORD = adminPassword;
process.env.ADMIN_PHARMACY_NAME = pharmacyName;

const { default: app } = await import("../../app.js");
const { default: connection } =
    await import("../../databases/better-sqlite/connection.js");

let server: Server | undefined;
let baseUrl: string;

before(async () => {
    await connection.migrate.latest();
    await connection.seed.run();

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

async function cookieFrom(headers: Headers, name: string): Promise<string> {
    const setCookies = headers
        .getSetCookie()
        .find((c) => c.startsWith(`${name}=`));
    assert.ok(setCookies, `set-cookie ${name} empty`);
    return setCookies.split(";")[0]!;
}

test("logs in with valid credentials without returning the password hash", async () => {
    const result = await postJson("/api/auth/login", {
        email: adminEmail.toUpperCase(),
        password: adminPassword,
    });

    assert.equal(result.status, 200);
    assert.equal(result.body.email, adminEmail);
    assert.equal(result.body.name, "ADMIN");
    assert.equal("passwordHash" in result.body, false);
    assert.equal("password_hash" in result.body, false);

    const accessCookie = await cookieFrom(result.headers, "auth_token");
    const refreshCookie = await cookieFrom(result.headers, "refresh_token");
    const authenticatedResponse = await fetch(`${baseUrl}/api/auth/me`, {
        headers: { cookie: accessCookie },
    });

    assert.equal(authenticatedResponse.status, 200);
    assert.deepEqual(await authenticatedResponse.json(), {
        id: result.body.id,
        pharmacyId: result.body.pharmacyId,
    });

    const refreshed = await postJson(
        "/api/auth/refresh",
        {},
        { cookie: refreshCookie },
    );
    assert.equal(refreshed.status, 200);
    assert.deepEqual(refreshed.body, { ok: true });

    const refreshedAccessCookie = await cookieFrom(
        refreshed.headers,
        "auth_token",
    );
    const refreshedRefreshCookie = await cookieFrom(
        refreshed.headers,
        "refresh_token",
    );
    const refreshedAuthResponse = await fetch(`${baseUrl}/api/auth/me`, {
        headers: { cookie: refreshedAccessCookie },
    });
    assert.equal(refreshedAuthResponse.status, 200);

    const logout = await postJson(
        "/api/auth/logout",
        {},
        { cookie: refreshedRefreshCookie },
    );
    assert.equal(logout.status, 200);
    assert.deepEqual(logout.body, { ok: true });
    assert.equal(await cookieFrom(logout.headers, "auth_token"), "auth_token=");
    assert.equal(
        await cookieFrom(logout.headers, "refresh_token"),
        "refresh_token=",
    );

    const revokedRefresh = await postJson(
        "/api/auth/refresh",
        {},
        { cookie: refreshedRefreshCookie },
    );
    assert.equal(revokedRefresh.status, 401);
});

test("rejects invalid login credentials", async () => {
    const result = await postJson("/api/auth/login", {
        email: adminEmail,
        password: `${adminPassword}x`,
    });

    assert.equal(result.status, 401);
    assert.equal(result.body.type, "Unauthorized");
    assert.equal(result.body.message, "Invalid credentials");
});

test("rejects missing login credentials", async () => {
    const result = await postJson("/api/auth/login", {});

    assert.equal(result.status, 400);
    assert.equal(result.body.type, "ValidationError");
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
