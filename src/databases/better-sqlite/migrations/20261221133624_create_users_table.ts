import type { Knex } from "knex";


export async function up(knex: Knex): Promise<void> {
    await knex.schema.createTable("pharmacies", (table) => {
        table.increments("id").primary()
        table.string("name").notNullable()
        table.timestamp("created_at").defaultTo(knex.fn.now())
    })

    await knex.schema.createTable("users", (table) => {
        table.increments("id").primary()
        table.string("email").notNullable().unique()
        table.string("password_hash").notNullable()
        table   
            .integer("pharmacy_id")
            .notNullable()
            .references("id")
            .inTable("pharmacies")
        table.timestamp("created_at").defaultTo(knex.fn.now())
    })
}


export async function down(knex: Knex): Promise<void> {
    await knex.schema.dropTableIfExists("users")
    await knex.schema.dropTableIfExists("pharmacies")
}

