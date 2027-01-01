import {
    Permission,
    PERMISSIONS,
    UserRole,
} from "../repositories/UserRepository.js";

export function permissionsForRole(role: UserRole): Permission[] {
    return [...PERMISSIONS[role]];
}

export function hasPermission(role: UserRole, permission: Permission): boolean {
    return (PERMISSIONS[role] as readonly string[]).includes(permission);
}
