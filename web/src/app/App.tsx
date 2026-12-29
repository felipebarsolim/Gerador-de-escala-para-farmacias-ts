import { useEffect, useState } from "react";
import { api } from "../shared/api";
import { LoginPage } from "../features/auth/LoginPage";
import { MainShell } from "./MainShell";

type SessionState = "loading" | "logged in" | "logged out";

export function App() {
    const [session, setSession] = useState<SessionState>("loading");

    useEffect(() => {
        api("/api/auth/me")
            .then(() => setSession("logged in"))
            .catch(() => setSession("logged out"));
    }, []);

    async function handleLogout() {
        await api("/api/auth/logout", { method: "POST" });
        setSession("logged out");
    }

    if (session === "loading") return <p>Carregando...</p>;
    if (session === "logged out") {
        return <LoginPage onLogin={() => setSession("logged in")} />;
    }

    return <MainShell onLogout={handleLogout} />;
}
