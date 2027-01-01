import type { AuthUser } from "../features/auth/types";

export function can(user: AuthUser | null, permission: string): boolean {
    return user?.permissions.includes(permission) ?? false;
}
