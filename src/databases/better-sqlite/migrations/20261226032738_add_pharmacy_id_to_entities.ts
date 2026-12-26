import type { Knex } from "knex";

const ENTITY_TABLES = [
    "employees",
    "tasks",
    "customer_traffic",
    "weekly_schedule",
    "service_schedule",
] as const

export async function up(knex: Knex): Promise<void> {
    for(const tableName of ENTITY_TABLES){
        await knex(tableName).del()
    }

    for(const tableName of ENTITY_TABLES){
        await knex.schema.alterTable(tableName, (table) => {
            table
                .integer("pharmacy_id")
                .notNullable()
                .references("id")
                .inTable("pharmacies")
        })
    }
}


export async function down(knex: Knex): Promise<void> {
    for(const tableName of ENTITY_TABLES){
        await knex.schema.alterTable(tableName, (table) => {
            table.dropColumn("pharmacy_id")
        })
    }
}

