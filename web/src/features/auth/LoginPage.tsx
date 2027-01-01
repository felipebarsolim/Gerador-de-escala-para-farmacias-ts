import { useState } from "react";
import { api } from "../../shared/api";
import { createLoginSchema } from "./loginSchema";
import type { AuthUser } from "./types";
import { SignupPage } from "./SignUpPage";

interface LoginPageProps {
    onLogin: (user: AuthUser) => void;
}

type FieldError = Partial<Record<"email" | "password", string>>;

export function LoginPage({ onLogin }: LoginPageProps) {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [saving, setSaving] = useState(false);

    const [fieldErrors, setFieldErrors] = useState<FieldError>({});
    const [formError, setFormError] = useState<string | null>(null);

    const [mode, setMode] = useState<"login" | "signUp">("login");

    if (mode === "signUp") {
        return (
            <SignupPage
                onSignup={onLogin}
                onBackToLogin={() => setMode("login")}
            />
        );
    }

    async function handleSubmit(event: React.FormEvent) {
        event.preventDefault();
        setFormError(null);

        const result = createLoginSchema.safeParse({ email, password });
        if (!result.success) {
            const errors: FieldError = {};
            for (const issue of result.error.issues) {
                const field = issue.path[0] as keyof FieldError;
                errors[field] ??= issue.message;
            }
            setFieldErrors(errors);
            return;
        }
        setFieldErrors({});
        setSaving(true);
        try {
            const user = await api<AuthUser>("/api/auth/login", {
                method: "POST",
                body: JSON.stringify(result.data),
            });
            onLogin(user);
        } catch {
            setFormError("Credenciais inválidas");
        } finally {
            setSaving(false);
        }
    }
    return (
        <section className="flex flex-col min-h-screen items-center justify-center bg-background p-4">
            <div className="w-full max-w-md rounded-card border border-border bg-surface p-6 shadow-sm">
                <h2 className="text-base font-bold mb-7">Login</h2>
                <form onSubmit={handleSubmit} className="flex flex-col gap-7">
                    <label className="flex flex-col gap-4 text-sm">
                        Email
                        <input
                            type="email"
                            autoComplete="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className="min-h-11 rounded-lg border border-border px-3"
                        />
                        {fieldErrors.email && (
                            <span className="text-sm text-danger mb-3">
                                {fieldErrors.email}
                            </span>
                        )}
                    </label>
                    <label className="flex flex-col gap-2 text-sm">
                        Senha
                        <input
                            type="password"
                            autoComplete="current-password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className="min-h-11 rounded-lg border border-border px-3"
                        />
                        {fieldErrors.password && (
                            <span className="text-sm text-danger">
                                {fieldErrors.password}
                            </span>
                        )}
                    </label>
                    {formError && (
                        <p className="text-sm text-danger">{formError}</p>
                    )}
                    <button
                        type="submit"
                        disabled={saving}
                        className="min-h-11 cursor-pointer rounded-lg bg-primary font-semibold text-white disabled:opacity-50"
                    >
                        {saving ? "Entrando..." : "Entrar"}
                    </button>
                    <label className="flex mt-1 text-sm text-muted">
                        É novo por aqui?
                        <button
                            className="text-primary px-2 cursor-pointer"
                            onClick={() => setMode("signUp")}
                        >
                            Criar conta
                        </button>
                    </label>
                </form>
            </div>
        </section>
    );
}
