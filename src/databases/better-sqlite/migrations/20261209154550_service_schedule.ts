import type { Knex } from "knex";

export async function up(knex: Knex): Promise<void> {
    await knex.schema.createTable("service_schedule", function (table) {
        table.increments("id").primary();
        table.integer("day").notNullable().checkPositive();
        table.json("service").notNullable();
        table.timestamps(true, true);
    });
}

export async function down(knex: Knex): Promise<void> {
    await knex.schema.dropTableIfExists("service_schedule");
}
