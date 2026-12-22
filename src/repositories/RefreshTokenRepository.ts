export interface RefreshTokenRecord {
    id: number;
    userId: number;
    tokenHash: string;
    expiresAt: Date;
    revokedAt: Date | null;
}

export interface RefreshTokenRepository {
    create(userId: number, tokenHash: string, expiresAt: Date): Promise<void>;
    findByHash(tokenHash: string): Promise<RefreshTokenRecord | null>;
    revoke(id: number, revokedAt: Date): Promise<void>;
    revokeAllForUser(userId: number, revokedAt: Date): Promise<void>;
}
