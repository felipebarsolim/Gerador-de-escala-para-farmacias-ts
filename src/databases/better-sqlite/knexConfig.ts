import "../../config/env.js";
import { fileURLToPath } from "node:url";
import path from "node:path";
import type { Knex } from "knex";

const projectRoot = path.resolve(
    path.dirname(fileURLToPath(import.meta.url)),
    "..",
    "..",
    "..",
);
const seedsDirectory = path.resolve(projectRoot, "src", "scripts");

const config = {
    test: {
        client: "better-sqlite3",
        connection: { filename: ":memory:" },
        useNullAsDefault: true,
        pool: { min: 0, max: 1 },
        migrations: {
            directory: path.resolve(
                projectRoot,
                "src",
                "databases",
                "better-sqlite",
                "migrations",
            ),
        },
        seeds: {
            directory: seedsDirectory,
            extension: "ts",
            loadExtensions: [".ts"],
        },
    },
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
        seeds: {
            directory: seedsDirectory,
            extension: "ts",
            loadExtensions: [".ts"],
        },
    },
    production: {
        client: "better-sqlite3",
        connection: {
            filename:
                process.env.DATABASE_PATH ??
                path.resolve(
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
        seeds: {
            directory: seedsDirectory,
            extension: "ts",
            loadExtensions: [".ts"],
        },
    },
} satisfies Record<string, Knex.Config>;

export default config;
