export interface AuthUser {
    id: number;
    name: string;
    email: string;
    pharmacyId: number;
    pharmacyName: string;
    role: "owner" | "editor" | "viewer";
    permissions: string[];
}

export interface PendingUser {
    id: number;
    name: string;
    email: string;
    pharmacyId: number;
    role: "owner" | "editor" | "viewer";
    status: "active" | "pending" | "rejected";
}
