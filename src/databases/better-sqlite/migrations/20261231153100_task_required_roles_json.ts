import type { Knex } from "knex";

function parseRoles(value: string): string[] {
    const roles: unknown = JSON.parse(value);
    if (
        !Array.isArray(roles) ||
        !roles.every((role) => typeof role === "string")
    ) {
        throw new Error("Cannot migrate invalid task required roles");
    }
    return roles;
}

export async function up(knex: Knex): Promise<void> {
    await knex.schema.alterTable("tasks", (table) => {
        table.json("required_roles").notNullable().defaultTo("[]");
    });

    const tasks = await knex("tasks").select("id", "required_role");
    for (const task of tasks) {
        await knex("tasks")
            .where({ id: task.id })
            .update({ required_roles: JSON.stringify([task.required_role]) });
    }

    await knex.schema.alterTable("tasks", (table) => {
        table.dropColumn("required_role");
    });
}

export async function down(knex: Knex): Promise<void> {
    const tasks = await knex("tasks").select("id", "required_roles");
    const legacyTasks = tasks.map((task) => {
        const roles = parseRoles(task.required_roles);
        const role = roles[0];
        if (roles.length !== 1 || typeof role !== "string") {
            throw new Error(
                "Cannot roll back tasks with multiple required roles",
            );
        }
        return { id: task.id, role };
    });

    await knex.schema.alterTable("tasks", (table) => {
        table.string("required_role").notNullable().defaultTo("");
    });

    for (const task of legacyTasks) {
        await knex("tasks")
            .where({ id: task.id })
            .update({ required_role: task.role });
    }

    await knex.schema.alterTable("tasks", (table) => {
        table.dropColumn("required_roles");
    });
}
