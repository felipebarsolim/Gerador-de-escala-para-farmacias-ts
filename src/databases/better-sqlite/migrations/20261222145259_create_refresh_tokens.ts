import type { Knex } from "knex";


export async function up(knex: Knex): Promise<void> {
    await knex.schema.createTable("refresh_tokens", (table) => {
        table.increments("id").primary();
        table
            .integer("user_id")
            .notNullable()
            .references("id")
            .inTable("users")
            .onDelete("CASCADE")
        table.string("token_hash").notNullable().unique()
        table.timestamp("expires_at").notNullable()
        table.timestamp("revoked_at").nullable()
        table.timestamp("created_at").defaultTo(knex.fn.now())
    })
}


export async function down(knex: Knex): Promise<void> {
    await knex.schema.dropTableIfExists("refresh_tokens")
}

