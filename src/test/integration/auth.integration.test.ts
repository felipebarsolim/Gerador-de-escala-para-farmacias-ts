import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, test } from "node:test";
import type { Server } from "node:http";
import jwt from "jsonwebtoken";
import "../../config/env.js";
import { hashRefreshToken } from "../../utils/refreshToken.js";

process.env.KNEX_ENV = "test";
process.env.LOG_LEVEL = "silent";
const jwtSecret = "integration-test-jwt-secret-at-least-32";
process.env.JWT_SECRET = jwtSecret;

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
        name: result.body.name,
        email: result.body.email,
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

test("signs up an owner and starts an authenticated session", async () => {
    const email = `signup-${randomUUID()}@example.test`;
    const password = `Signup-${randomUUID()}`;
    const result = await postJson("/api/auth/signup", {
        name: "New Owner",
        email,
        password,
        pharmacyName: `Signup Pharmacy ${randomUUID()}`,
    });

    assert.equal(result.status, 201);
    assert.equal(result.body.email, email);
    assert.equal(result.body.name, "New Owner");
    assert.equal(result.body.role, "owner");
    assert.equal("passwordHash" in result.body, false);

    const accessCookie = await cookieFrom(result.headers, "auth_token");
    const authenticatedResponse = await fetch(`${baseUrl}/api/auth/me`, {
        headers: { cookie: accessCookie },
    });
    assert.equal(authenticatedResponse.status, 200);
    assert.equal((await authenticatedResponse.json()).email, email);

    const login = await postJson("/api/auth/login", { email, password });
    assert.equal(login.status, 200);
    assert.equal(login.body.email, email);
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

test("rejects protected entity routes without an access cookie", async () => {
    const response = await fetch(`${baseUrl}/api/employees`);

    assert.equal(response.status, 401);
    assert.equal((await response.json()).type, "Unauthorized");
});

test("rejects an expired access cookie", async () => {
    const expiredAccessToken = jwt.sign({ pharmacyId: 1 }, jwtSecret, {
        subject: "1",
        expiresIn: -1,
        algorithm: "HS256",
    });
    const response = await fetch(`${baseUrl}/api/employees`, {
        headers: { cookie: `auth_token=${expiredAccessToken}` },
    });

    assert.equal(response.status, 401);
    assert.equal((await response.json()).type, "Unauthorized");
});

test("rejects an expired refresh cookie", async () => {
    const login = await postJson("/api/auth/login", {
        email: adminEmail,
        password: adminPassword,
    });
    assert.equal(login.status, 200);

    const refreshCookie = await cookieFrom(login.headers, "refresh_token");
    const refreshToken = refreshCookie.slice("refresh_token=".length);
    await connection("refresh_tokens")
        .where({ token_hash: hashRefreshToken(refreshToken) })
        .update({ expires_at: new Date(Date.now() - 1000).toISOString() });

    const result = await postJson(
        "/api/auth/refresh",
        {},
        { cookie: refreshCookie },
    );

    assert.equal(result.status, 401);
    assert.equal(result.body.type, "Unauthorized");
});

test("revokes all refresh tokens when a refresh token is reused", async () => {
    const login = await postJson("/api/auth/login", {
        email: adminEmail,
        password: adminPassword,
    });
    assert.equal(login.status, 200);

    const firstRefreshCookie = await cookieFrom(login.headers, "refresh_token");
    const refresh = await postJson(
        "/api/auth/refresh",
        {},
        { cookie: firstRefreshCookie },
    );
    assert.equal(refresh.status, 200);
    const rotatedRefreshCookie = await cookieFrom(
        refresh.headers,
        "refresh_token",
    );

    const reused = await postJson(
        "/api/auth/refresh",
        {},
        { cookie: firstRefreshCookie },
    );
    assert.equal(reused.status, 401);

    const user = await connection("users")
        .select("id")
        .where({ email: adminEmail })
        .first();
    assert.ok(user);
    const refreshRecords = await connection("refresh_tokens")
        .select("revoked_at")
        .where({ user_id: user.id });
    assert.ok(refreshRecords.length >= 2);
    assert.ok(refreshRecords.every((record) => record.revoked_at !== null));

    const rotatedTokenReuse = await postJson(
        "/api/auth/refresh",
        {},
        { cookie: rotatedRefreshCookie },
    );
    assert.equal(rotatedTokenReuse.status, 401);
});

test("returns 429 on the sixth failed login attempt", async () => {
    const rateLimitedEmail = `rate-limit-${randomUUID()}@example.test`;

    for (let attempt = 1; attempt <= 5; attempt++) {
        const result = await postJson("/api/auth/login", {
            email: rateLimitedEmail,
            password: "invalid-password",
        });
        assert.equal(result.status, 401);
    }

    const sixthAttempt = await postJson("/api/auth/login", {
        email: rateLimitedEmail,
        password: "invalid-password",
    });

    assert.equal(sixthAttempt.status, 429);
    assert.equal(sixthAttempt.body.type, "TooManyRequests");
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
