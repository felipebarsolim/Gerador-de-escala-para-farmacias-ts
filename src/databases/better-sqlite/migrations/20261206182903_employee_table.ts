import type { Knex } from "knex";

export async function up(knex: Knex): Promise<void> {
    await knex.schema.createTable("employees", function (table) {
        table.string("id").primary().notNullable();
        table.string("name").notNullable();
        table.string("role").notNullable();
        table.json("weekly_schedule").notNullable();
        table.boolean("is_working").notNullable().defaultTo(false);
        table.timestamps(true, true);
    });

    await knex.schema.createTable("tasks", function (table) {
        table.increments("id").primary().unique();
        table.string("name").notNullable();
        table.string("urgency").notNullable().checkPositive();
        table.string("category").notNullable();
        table.string("required_role").notNullable();
        table.string("expected_duration").notNullable().checkPositive();
        table.boolean("is_finished").notNullable().defaultTo(false);
        table.boolean("on_going").notNullable().defaultTo(false);
        table.timestamps(true, true);
    });

    await knex.schema.createTable("customer_traffic", function (table) {
        table.increments("id").notNullable().primary().unique();
        table.integer("day_of_week").notNullable().checkPositive();
        table.integer("hour").notNullable().checkPositive();
        table.integer("customer_volume").notNullable().checkPositive();
        table.timestamps(true, true);
    });
}

export async function down(knex: Knex): Promise<void> {
    await knex.schema.dropTableIfExists("employees");
    await knex.schema.dropTableIfExists("tasks");
    await knex.schema.dropTableIfExists("customer_traffic");
}
