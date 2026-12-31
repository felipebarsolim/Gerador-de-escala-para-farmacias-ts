import { useEffect, useState } from "react";
import { api } from "../shared/api";
import { LoginPage } from "../features/auth/LoginPage";
import type { AuthUser } from "../features/auth/types";
import { MainShell } from "./MainShell";

type SessionState = "loading" | "logged in" | "logged out";

export function App() {
    const [session, setSession] = useState<SessionState>("loading");
    const [user, setUser] = useState<AuthUser | null>(null);

    useEffect(() => {
        let isCurrent = true;

        api<AuthUser>("/api/auth/me")
            .then((authenticatedUser) => {
                if (!isCurrent) return;
                setUser(authenticatedUser);
                setSession("logged in");
            })
            .catch(() => {
                if (isCurrent) setSession("logged out");
            });

        return () => {
            isCurrent = false;
        };
    }, []);

    async function handleLogout() {
        await api("/api/auth/logout", { method: "POST" });
        setUser(null);
        setSession("logged out");
    }

    if (session === "loading") return <p>Carregando...</p>;
    if (session === "logged out") {
        return (
            <LoginPage
                onLogin={(authenticatedUser) => {
                    setUser(authenticatedUser);
                    setSession("logged in");
                }}
            />
        );
    }

    if (!user) return <p>Carregando...</p>;

    return <MainShell user={user} onLogout={handleLogout} />;
}
