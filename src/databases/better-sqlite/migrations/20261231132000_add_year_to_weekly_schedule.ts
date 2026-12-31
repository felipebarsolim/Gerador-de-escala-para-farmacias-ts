import type { Knex } from "knex";

export async function up(knex: Knex): Promise<void> {
    const currentYear = new Date().getUTCFullYear();
    await knex.schema.alterTable("weekly_schedule", (table) => {
        table.integer("year").notNullable().defaultTo(currentYear);
    });
}

export async function down(knex: Knex): Promise<void> {
    await knex.schema.alterTable("weekly_schedule", (table) => {
        table.dropColumn("year");
    });
}
