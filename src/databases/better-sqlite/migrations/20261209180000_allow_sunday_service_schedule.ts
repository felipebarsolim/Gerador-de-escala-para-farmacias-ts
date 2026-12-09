import type { Knex } from "knex";

async function rebuildServiceScheduleTable(
    knex: Knex,
    tableName: string,
    allowSunday: boolean,
): Promise<void> {
    await knex.schema.createTable(tableName, (table) => {
        table.increments("id").primary();
        const day = table.integer("day").notNullable();
        if (allowSunday) {
            day.checkBetween([0, 6]);
        } else {
            day.checkPositive();
        }
        table.json("service").notNullable();
        table.timestamps(true, true);
    });

    const rows = await knex("service_schedule").select(
        "id",
        "day",
        "service",
        "created_at",
        "updated_at",
    );
    if (rows.length > 0) {
        await knex(tableName).insert(rows);
    }

    await knex.schema.dropTable("service_schedule");
    await knex.schema.renameTable(tableName, "service_schedule");
}

export async function up(knex: Knex): Promise<void> {
    await rebuildServiceScheduleTable(knex, "service_schedule_with_sunday", true);
}

export async function down(knex: Knex): Promise<void> {
    await rebuildServiceScheduleTable(knex, "service_schedule_without_sunday", false);
}
