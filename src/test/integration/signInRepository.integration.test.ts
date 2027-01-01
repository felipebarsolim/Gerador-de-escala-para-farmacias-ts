import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";

process.env.KNEX_ENV = "test";

const { default: connection } =
    await import("../../databases/better-sqlite/connection.js");
const { KnexPharmacyRepository } =
    await import("../../databases/better-sqlite/repositories/Pharmacy.respository.js");
const { KnexSignUpRepository } =
    await import("../../databases/better-sqlite/repositories/SignInRepository.js");
const { KnexUserRepository } =
    await import("../../databases/better-sqlite/repositories/User.repository.js");

test("creates a pharmacy and active user in one transaction", async () => {
    await connection.migrate.latest();

    const repository = new KnexSignUpRepository(
        new KnexUserRepository(),
        new KnexPharmacyRepository(),
    );
    const email = `signup-${randomUUID()}@example.test`;
    const firstPharmacyName = `Sign-up Pharmacy ${randomUUID()}`;
    const rollbackPharmacyName = `Rollback Pharmacy ${randomUUID()}`;
    const data = {
        name: "New User",
        email,
        password: randomUUID(),
        pharmacyName: firstPharmacyName,
        role: "owner" as const,
        status: "active" as const,
    };

    const user = await repository.create(data);
    assert.ok(user);
    assert.equal(user.name, data.name);
    assert.equal(user.email, email);
    assert.equal(user.role, data.role);
    assert.equal(user.status, "active");

    await assert.rejects(
        repository.create({
            ...data,
            pharmacyName: rollbackPharmacyName,
            role: "editor",
        }),
    );

    const rolledBackPharmacies = await connection("pharmacies")
        .where({ name: rollbackPharmacyName })
        .select("id");
    assert.equal(rolledBackPharmacies.length, 0);

    const pharmacies = await connection("pharmacies")
        .where({ name: firstPharmacyName })
        .select("id");
    assert.equal(pharmacies.length, 1);
});
