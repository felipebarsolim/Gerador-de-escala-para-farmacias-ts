import assert from "node:assert/strict";
import { ApiError } from "../../utils/APIerror.js";

export async function assertApiError(
    action: Promise<unknown>,
    type: string,
    statusCode: number,
    message?: string,
): Promise<void> {
    await assert.rejects(action, (error: unknown) => {
        assert.ok(error instanceof ApiError);
        assert.equal(error.type, type);
        assert.equal(error.statusCode, statusCode);
        if (message !== undefined) assert.equal(error.message, message);
        return true;
    });
}
