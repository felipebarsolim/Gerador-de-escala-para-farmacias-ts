import "../config/env.js";
import type { Knex } from "knex";
import { hashPassword } from "../utils/password.js";

interface PharmacyRow {
    id: number;
}

interface UserRow {
    id: number;
    email: string;
}

export async function seed(knex: Knex): Promise<void> {
    const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const password = process.env.ADMIN_PASSWORD;
    if (!email || !password) {
        throw new Error("Define ADMIN_EMAIL and ADMIN_PASSWORD");
    }

    await knex.transaction(async (transaction) => {
        let pharmacy = await transaction<PharmacyRow>("pharmacies")
            .select("id")
            .orderBy("id", "asc")
            .first();

        if (!pharmacy) {
            await transaction("pharmacies").insert({
                name: process.env.ADMIN_PHARMACY_NAME ?? "My Pharmacy",
            });
            pharmacy = await transaction<PharmacyRow>("pharmacies")
                .select("id")
                .orderBy("id", "asc")
                .first();
        }

        if (!pharmacy) {
            throw new Error("Could not create or find a pharmacy");
        }

        const existingUser = await transaction<UserRow>("users")
            .select("id")
            .where({ email })
            .first();
        if (existingUser) return;

        await transaction("users").insert({
            name: "ADMIN",
            email,
            password_hash: await hashPassword(password),
            pharmacy_id: pharmacy.id,
            role: "owner",
            status: "active",
        });
    });
}
