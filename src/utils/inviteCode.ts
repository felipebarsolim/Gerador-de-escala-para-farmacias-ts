import { createHash, randomBytes } from "node:crypto";

export function generateInviteCode(): string {
    return randomBytes(9).toString("base64url");
}

export function hashInviteCode(code: string): string {
    return createHash("sha256").update(code.trim()).digest("hex");
}
