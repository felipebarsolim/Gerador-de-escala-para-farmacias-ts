import { signAuthToken } from "../../utils/jwt.js";

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    process.env.JWT_SECRET = "integration-test-jwt-secret-at-least-32";
}

export const authHeaders = (): { cookie: string } => {
    const token = signAuthToken({
        userId: 1,
        pharmacyId: 1,
        role: "owner",
    });
    return { cookie: `auth_token=${token}` };
};
