import { Request, Response } from "express";
import { ACCESS_TTL_MS } from "./jwt.js";
import { REFRESH_TTL_MS } from "./refreshToken.js";

export const readCookie = (req: Request, name: string): string | null => {
    const header = req.headers.cookie;
    if (!header) return null;
    for (const part of header.split(";")) {
        const [key, ...rest] = part.trim().split("=");
        if (key === name) return decodeURIComponent(rest.join("="));
    }
    return null;
};

const base = {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
};

export const setAuthCookies = (
    res: Response,
    accessToken: string,
    refreshToken: string,
): void => {
    res.cookie("auth_token", accessToken, {
        ...base,
        path: "/",
        maxAge: ACCESS_TTL_MS,
    });
    res.cookie("refresh_token", refreshToken, {
        ...base,
        path: "/api/auth",
        maxAge: REFRESH_TTL_MS,
    });
};

export const clearAuthCookies = (res: Response): void => {
    res.clearCookie("auth_token", { ...base, path: "/" });
    res.clearCookie("refresh_token", { ...base, path: "/api/auth" });
};
