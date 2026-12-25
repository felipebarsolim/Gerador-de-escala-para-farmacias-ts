import { useState } from "react";
import { api } from "../../shared/api";

interface LoginPageProps {
    onLogin: () => void;
}

export function LoginPage({ onLogin }: LoginPageProps) {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    async function handleSubmit(event: React.FormEvent) {
        event.preventDefault();
        setError(null);
        setLoading(true);
        try {
            await api("/api/auth/login", {
                method: "POST",
                body: JSON.stringify({ email, password }),
            });
            onLogin();
        } catch {
            setError("Credenciais inválidas");
        } finally {
            setLoading(false);
        }
    }
    return (
        <form onSubmit={handleSubmit}>
            <h1>Login</h1>
            <label>
                Email
                <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                />
            </label>
            <label>
                Senha
                <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                />
            </label>
            <button type="submit" disabled={loading}>
                Entrar
            </button>
            {error && <p>{error}</p>}
        </form>
    );
}
