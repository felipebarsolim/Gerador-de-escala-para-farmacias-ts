import type { Knex } from "knex";


export async function up(knex: Knex): Promise<void> {
    await knex.schema.alterTable("users", (table) => {
        table
            .string("role")
            .notNullable()
            .defaultTo("owner");
        table.string("status").defaultTo("active").notNullable();
    })
}


export async function down(knex: Knex): Promise<void> {
    await knex.schema.alterTable("users", (table) => {
        table.dropColumn("role")
        table.dropColumn("status")
    })
}

