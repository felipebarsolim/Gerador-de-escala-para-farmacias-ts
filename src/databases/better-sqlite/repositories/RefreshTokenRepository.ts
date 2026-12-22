import {
    RefreshTokenRecord,
    RefreshTokenRepository,
} from "../../../repositories/RefreshTokenRepository.js";
import connection from "../connection.js";

interface RefreshTokenRow {
    id: number;
    user_id: number;
    token_hash: string;
    expires_at: string;
    revoked_at: string | null;
}

export class KnexRefreshTokenRepository implements RefreshTokenRepository {
    private readonly tableName = "refresh_tokens";
    private toDomain(row: RefreshTokenRow): RefreshTokenRecord {
        return {
            id: row.id,
            userId: row.user_id,
            tokenHash: row.token_hash,
            expiresAt: new Date(row.expires_at),
            revokedAt: row.revoked_at ? new Date(row.revoked_at) : null,
        };
    }

    async create(
        userId: number,
        tokenHash: string,
        expiresAt: Date,
    ): Promise<void> {
        await connection(this.tableName).insert({
            user_id: userId,
            token_hash: tokenHash,
            expires_at: expiresAt.toISOString(),
        });
    }
    async findByHash(tokenHash: string): Promise<RefreshTokenRecord | null> {
        const row = await connection<RefreshTokenRow>(this.tableName)
            .where({ token_hash: tokenHash })
            .first();
        return row ? this.toDomain(row) : null;
    }

    async revoke(id: number, revokedAt: Date): Promise<void> {
        await connection(this.tableName)
            .where({ id })
            .update({ revoked_at: revokedAt.toISOString() });
    }

    async revokeAllForUser(userId: number, revokedAt: Date): Promise<void> {
        await connection(this.tableName)
            .where({ user_id: userId })
            .whereNull("revoked_at")
            .update({ revoked_at: revokedAt.toISOString() });
    }
}
