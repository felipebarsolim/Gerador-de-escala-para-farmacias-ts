export interface AuthUser {
    id: number;
    name: string;
    email: string;
    pharmacyId: number;
    role: "owner" | "editor" | "viewer";
    permissions: string[];
}
