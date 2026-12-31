import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import knex from "knex";
import { test } from "node:test";

process.env.KNEX_ENV = "test";
const adminEmail =
    process.env.ADMIN_EMAIL?.trim().toLowerCase() ||
    `seed-test-${randomUUID()}@example.test`;
const adminPassword = process.env.ADMIN_PASSWORD || randomUUID();
const pharmacyName =
    process.env.ADMIN_PHARMACY_NAME?.trim() ||
    `Seed Test Pharmacy ${randomUUID()}`;
process.env.ADMIN_EMAIL = adminEmail;
process.env.ADMIN_PASSWORD = adminPassword;
process.env.ADMIN_PHARMACY_NAME = pharmacyName;

const { default: config } =
    await import("../../databases/better-sqlite/knexConfig.js");

test("runs the admin seed through Knex and does not create duplicates", async () => {
    const connection = knex(config.test);
    try {
        await connection.migrate.latest();
        await connection.seed.run();
        await connection.seed.run();

        const users = await connection("users")
            .select("id", "name", "pharmacy_id", "role", "status")
            .where({ email: adminEmail });
        assert.equal(users.length, 1);
        assert.equal(users[0]?.name, "ADMIN");
        assert.equal(users[0]?.role, "admin");
        assert.equal(users[0]?.status, "active");

        const pharmacies = await connection("pharmacies").select("id", "name");
        assert.equal(pharmacies.length, 1);
        assert.equal(pharmacies[0]?.name, pharmacyName);
    } finally {
        await connection.destroy();
    }
});
