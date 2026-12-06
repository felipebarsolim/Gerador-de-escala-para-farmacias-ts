import type { Knex } from "knex";

export async function up(knex: Knex): Promise<void> {
    await knex.schema.createTable("employees", function (table) {
        table.string("id").primary().notNullable();
        table.string("name").notNullable();
        table.string("role").notNullable();
        table.json("weekly_schedule").notNullable();
        table.boolean("is_working").notNullable().defaultTo(false);
        table.timestamps();
    });
}

export async function down(knex: Knex): Promise<void> {
    await knex.schema.dropTableIfExists("employees");
}
