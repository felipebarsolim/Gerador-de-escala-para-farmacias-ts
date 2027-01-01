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

async function getJson(
    path: string,
    extraHeaders: Record<string, string> = {},
) {
    const response = await fetch(`${baseUrl}${path}`, {
        method: "GET",
        headers: { ...extraHeaders },
    });

    return {
        status: response.status,
        body: await response.json(),
        headers: response.headers,
    };
}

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

async function patchJson(
    path: string,
    body: unknown,
    extraHeaders: Record<string, string> = {},
) {
    const response = await fetch(`${baseUrl}${path}`, {
        method: "PATCH",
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

async function deleteJson(
    path: string,
    extraHeaders: Record<string, string> = {},
) {
    const response = await fetch(`${baseUrl}${path}`, {
        method: "DELETE",
        headers: { "content-type": "application/json", ...extraHeaders },
    });

    return {
        status: response.status,
        body: JSON.stringify(response.json()),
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

async function createOwner() {
    const email = `owner-${randomUUID()}@example.test`;
    const password = `Owner-${randomUUID()}`;
    const result = await postJson("/api/auth/signup", {
        name: "Pharmacy Owner",
        email,
        password,
        pharmacyName: `Owner Pharmacy ${randomUUID()}`,
    });
    assert.equal(result.status, 201);

    return {
        email,
        password,
        pharmacyId: result.body.pharmacyId as number,
        accessCookie: await cookieFrom(result.headers, "auth_token"),
    };
}

async function generateInviteCode(accessCookie: string): Promise<string> {
    const result = await postJson(
        "/api/auth/generate-invite-code",
        {},
        { cookie: accessCookie },
    );
    assert.equal(result.status, 200);
    assert.equal(typeof result.body.inviteCode, "string");
    return result.body.inviteCode;
}

async function joinWithInvite(inviteCode: string) {
    const email = `supervisor-${randomUUID()}@example.test`;
    const password = `Supervisor-${randomUUID()}`;
    const result = await postJson("/api/auth/join", {
        name: "New Supervisor",
        email,
        password,
        inviteCode,
    });
    return { email, password, result };
}

async function acceptsNewUserByOwner(role: string) {
    interface UserReview {
        id: number;
        name: string;
        email: string;
        pharmacyId: number;
        role: string;
        status: string;
    }

    const owner = await createOwner();
    const inviteCode = await generateInviteCode(owner.accessCookie);
    const credencials = await joinWithInvite(inviteCode);
    const response = await getJson("/api/auth/pending-users", {
        cookie: owner.accessCookie,
    });
    const user = response.body[0] as UserReview;
    await patchJson(
        `/api/auth/pending-users/:${user.id}`,
        { userId: user.id, decision: "approve", role },
        { cookie: owner.accessCookie },
    );
    return credencials;
}

test("viewer can only read, not create or delete", async () => {
    const viewer = await acceptsNewUserByOwner("viewer");
    const { body, headers } = await postJson("/api/auth/login", {
        email: viewer.email,
        password: viewer.password,
    });

    const accessCookie = await cookieFrom(headers, "auth_token");
    const userViewer = {
        id: body.id,
        name: body.name,
        email: body.email,
        pharmacyId: body.pharmacyId,
        role: body.role,
        permissions: body.permissions,
        accessCookie,
    };

    const reademployees = await getJson("/api/employees", {
        cookie: userViewer.accessCookie,
    });
    assert.equal(reademployees.status, 200);

    const createEmployees = await postJson(
        "/api/employees",
        {},
        {
            cookie: userViewer.accessCookie,
        },
    );
    assert.equal(createEmployees.status, 403);

    const deleteTask = await deleteJson("/api/tasks/:1", {
        cookie: userViewer.accessCookie,
    });

    assert.equal(deleteTask.status, 403);
});

test("editor can create, but not generate an invite code or list pending users", async () => {
    const editor = await acceptsNewUserByOwner("editor");

    const { body, headers } = await postJson("/api/auth/login", {
        email: editor.email,
        password: editor.password,
    });

    const accessCookie = await cookieFrom(headers, "auth_token");

    const userEditor = {
        id: body.id,
        name: body.name,
        email: body.email,
        pharmacyId: body.pharmacyId,
        role: body.role,
        permissions: body.permissions,
        accessCookie,
    };

    const createEmployees = await postJson(
        "/api/employees",
        { id: "99999", name: "test", role: "attendant" },
        { cookie: userEditor.accessCookie },
    );

    assert.equal(createEmployees.status, 201);

    const inviteCode = await postJson(
        "/api/auth/generate-invite-code",
        {},
        {
            cookie: userEditor.accessCookie,
        },
    );
    assert.equal(inviteCode.status, 403);

    const pendingUsers = await getJson("/api/auth/pending-users", {
        cookie: userEditor.accessCookie,
    });

    assert.equal(pendingUsers.status, 403);
});

test("logs in with valid credentials without returning the password hash", async () => {
    const result = await postJson("/api/auth/login", {
        email: adminEmail.toUpperCase(),
        password: adminPassword,
    });

    assert.equal(result.status, 200);
    assert.equal(result.body.email, adminEmail);
    assert.equal(result.body.name, "ADMIN");
    assert.equal(result.body.pharmacyName, pharmacyName);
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
        pharmacyName: result.body.pharmacyName,
        role: result.body.role,
        permissions: result.body.permissions,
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

test("joins with an owner invite, stays pending, then logs in as an approved editor", async () => {
    const owner = await createOwner();
    const inviteCode = await generateInviteCode(owner.accessCookie);
    const joined = await joinWithInvite(inviteCode);

    assert.equal(joined.result.status, 201);
    assert.deepEqual(joined.result.body, { status: "pending" });

    const pendingUser = await connection("users")
        .select("id", "role", "status", "pharmacy_id")
        .where({ email: joined.email })
        .first();
    assert.ok(pendingUser);
    assert.equal(pendingUser.role, "viewer");
    assert.equal(pendingUser.status, "pending");
    assert.equal(pendingUser.pharmacy_id, owner.pharmacyId);

    const pendingLogin = await postJson("/api/auth/login", {
        email: joined.email,
        password: joined.password,
    });
    assert.equal(pendingLogin.status, 403);

    const approval = await patchJson(
        `/api/auth/pending-users/${pendingUser.id}`,
        {
            userId: pendingUser.id,
            decision: "approve",
            role: "editor",
        },
        { cookie: owner.accessCookie },
    );
    assert.equal(approval.status, 200);
    assert.equal(approval.body.role, "editor");
    assert.equal(approval.body.status, "active");
    assert.equal("passwordHash" in approval.body, false);
    assert.equal("password_hash" in approval.body, false);

    const approvedUser = await connection("users")
        .select("role", "status")
        .where({ email: joined.email })
        .first();
    assert.equal(approvedUser?.role, "editor");
    assert.equal(approvedUser?.status, "active");

    const approvedLogin = await postJson("/api/auth/login", {
        email: joined.email,
        password: joined.password,
    });
    assert.equal(approvedLogin.status, 200);
});

test("rejects an incorrect invite without creating a user", async () => {
    const owner = await createOwner();
    const inviteCode = await generateInviteCode(owner.accessCookie);
    const joined = await joinWithInvite(`${inviteCode}-wrong`);

    assert.equal(joined.result.status, 400);
    assert.equal(joined.result.body.message, "Invalid invite code");

    const user = await connection("users")
        .select("id")
        .where({ email: joined.email })
        .first();
    assert.equal(user, undefined);
});

test("does not allow an owner to approve a pending user from another pharmacy", async () => {
    const firstOwner = await createOwner();
    const secondOwner = await createOwner();
    const inviteCode = await generateInviteCode(firstOwner.accessCookie);
    const joined = await joinWithInvite(inviteCode);
    assert.equal(joined.result.status, 201);

    const pendingUser = await connection("users")
        .select("id", "role", "status")
        .where({ email: joined.email })
        .first();
    assert.ok(pendingUser);

    const approval = await patchJson(
        `/api/auth/pending-users/${pendingUser.id}`,
        {
            userId: pendingUser.id,
            decision: "approve",
            role: "editor",
        },
        { cookie: secondOwner.accessCookie },
    );
    assert.equal(approval.status, 404);

    const unchangedUser = await connection("users")
        .select("role", "status")
        .where({ email: joined.email })
        .first();
    assert.equal(unchangedUser?.role, "viewer");
    assert.equal(unchangedUser?.status, "pending");
});

test("regenerating an invite invalidates the previous code", async () => {
    const owner = await createOwner();
    const oldInviteCode = await generateInviteCode(owner.accessCookie);
    const currentInviteCode = await generateInviteCode(owner.accessCookie);
    assert.notEqual(currentInviteCode, oldInviteCode);

    const oldCodeJoin = await joinWithInvite(oldInviteCode);
    assert.equal(oldCodeJoin.result.status, 400);
    const oldCodeUser = await connection("users")
        .where({ email: oldCodeJoin.email })
        .first();
    assert.equal(oldCodeUser, undefined);

    const currentCodeJoin = await joinWithInvite(currentInviteCode);
    assert.equal(currentCodeJoin.result.status, 201);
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
