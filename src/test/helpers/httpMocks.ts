import type { NextFunction, Request, Response } from "express";

export interface HttpMockState {
    statusCode: number | undefined;
    body: unknown;
}

export function createHttpMocks(
    body?: unknown,
    params: Record<string, string | string[]> = {},
) {
    const state: HttpMockState = {
        statusCode: undefined,
        body: undefined,
    };
    const errors: unknown[] = [];
    const response = {
        status(statusCode: number) {
            state.statusCode = statusCode;
            return response;
        },
        json(responseBody?: unknown) {
            state.body = responseBody;
            return response;
        },
    };

    return {
        req: { body, params, auth: { pharmacyId: 7 } } as unknown as Request,
        res: response as unknown as Response,
        next: ((error?: unknown) => {
            if (error !== undefined) errors.push(error);
        }) as NextFunction,
        errors,
        state,
    };
}
