import type { Knex } from "knex";


export async function up(knex: Knex): Promise<void> {
    await knex.schema.alterTable("pharmacies", (table) => {
        table.string("invite_code_hash").unique();
    })
}


export async function down(knex: Knex): Promise<void> {
    await knex.schema.alterTable("pharmacies", (table) => {
        table.dropColumn("invite_code_hash")
    })
}

