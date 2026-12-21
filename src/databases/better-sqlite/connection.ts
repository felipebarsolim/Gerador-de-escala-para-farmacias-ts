import "../../config/env.js";
import knex, { type Knex } from "knex";
import config from "./knexConfig.js";

const environment =
    process.env.KNEX_ENV ?? process.env.NODE_ENV ?? "development";

function isKnexEnvironment(value: string): value is keyof typeof config {
    return Object.hasOwn(config, value);
}

if (!isKnexEnvironment(environment)) {
    throw new Error(`Ambiente Knex não configurado: ${environment}`);
}

const connection: Knex = knex(config[environment]);

export default connection;
