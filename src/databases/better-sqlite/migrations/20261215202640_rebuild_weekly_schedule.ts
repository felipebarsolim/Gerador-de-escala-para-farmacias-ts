import type { Knex } from "knex";


export async function up(knex: Knex): Promise<void> {
    await knex.schema.alterTable("weekly_schedule", (table) => {
        table.renameColumn("mounth", "month")
        table.renameColumn("inicial_day", "start_day")
    })
}


export async function down(knex: Knex): Promise<void> {
    await knex.schema.alterTable("weekly_schedule", (table) => {
        table.renameColumn("start_day", "inicial_day")
        table.renameColumn("month", "mounth")
    })
}

