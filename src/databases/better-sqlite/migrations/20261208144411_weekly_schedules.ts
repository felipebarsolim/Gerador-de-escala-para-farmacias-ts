import type { Knex } from "knex";

export async function up(knex: Knex): Promise<void> {
    await knex.schema.createTable("weekly_schedule", (table) => {
        table.increments("id").primary();
        table.integer("mounth").notNullable();
        table.integer("inicial_day").notNullable();
        table.json("days_of_week").notNullable();
        table.timestamps(true, true);
    });
}

export async function down(knex: Knex): Promise<void> {
    await knex.schema.dropTableIfExists("weekly_schedule");
}
