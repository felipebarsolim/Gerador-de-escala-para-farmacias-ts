import { fileURLToPath } from "node:url";
import path from "node:path";
import type { Knex } from "knex";

const projectRoot = path.resolve(
    path.dirname(fileURLToPath(import.meta.url)),
    "..",
    "..",
    "..",
);

const config = {
    development: {
        client: "better-sqlite3",
        connection: {
            filename: path.resolve(
                projectRoot,
                "src",
                "databases",
                "better-sqlite",
                "database.sqlite",
            ),
        },
        useNullAsDefault: true,
        migrations: {
            directory: path.resolve(
                projectRoot,
                "src",
                "databases",
                "better-sqlite",
                "migrations",
            ),
        },
    },
} satisfies Record<string, Knex.Config>;

export default config;
