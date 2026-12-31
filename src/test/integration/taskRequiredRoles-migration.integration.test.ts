import assert from "node:assert/strict";
import { test } from "node:test";
import knex, { type Knex } from "knex";
import {
    down,
    up,
} from "../../databases/better-sqlite/migrations/20261231153100_task_required_roles_json.js";

test("migrates existing task roles to JSON arrays", async () => {
    const database: Knex = knex({
        client: "better-sqlite3",
        connection: { filename: ":memory:" },
        useNullAsDefault: true,
        pool: { min: 0, max: 1 },
    });

    try {
        await database.schema.createTable("tasks", (table) => {
            table.increments("id").primary();
            table.string("required_role").notNullable();
        });
        await database("tasks").insert({ required_role: "attendant" });

        await up(database);

        const migratedTask = await database("tasks").first();
        assert.ok(migratedTask);
        assert.deepEqual(JSON.parse(migratedTask.required_roles), [
            "attendant",
        ]);
        assert.equal(
            await database.schema.hasColumn("tasks", "required_role"),
            false,
        );

        await database("tasks")
            .where({ id: migratedTask.id })
            .update({
                required_roles: JSON.stringify(["attendant", "pharmacist"]),
            });
        await assert.rejects(
            down(database),
            /Cannot roll back tasks with multiple required roles/,
        );
        assert.equal(
            await database.schema.hasColumn("tasks", "required_roles"),
            true,
        );

        await database("tasks")
            .where({ id: migratedTask.id })
            .update({ required_roles: JSON.stringify(["attendant"]) });
        await down(database);

        const rolledBackTask = await database("tasks").first();
        assert.ok(rolledBackTask);
        assert.equal(rolledBackTask.required_role, "attendant");
        assert.equal(
            await database.schema.hasColumn("tasks", "required_roles"),
            false,
        );
    } finally {
        await database.destroy();
    }
});
