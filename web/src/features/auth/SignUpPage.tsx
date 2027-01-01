import { useState } from "react";
import { api } from "../../shared/api";
import { createSignUpSchema } from "./signUpSchema";
import type { AuthUser } from "./types";

interface SignupPageProps {
    onSignup: (user: AuthUser) => void;
    onBackToLogin: () => void;
}

type FieldError = Partial<
    Record<"name" | "email" | "password" | "pharmacyName", string>
>;

export function SignupPage({ onSignup, onBackToLogin }: SignupPageProps) {
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [pharmacyName, setPharmacyName] = useState("");
    const [saving, setSaving] = useState(false);
    const [fieldErrors, setFieldErrors] = useState<FieldError>({});
    const [formError, setFormError] = useState<string | null>(null);

    async function handleSubmit(event: React.FormEvent) {
        event.preventDefault();
        setFormError(null);

        const result = createSignUpSchema.safeParse({
            name,
            email,
            password,
            pharmacyName,
        });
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
            const user = await api<AuthUser>("/api/auth/signup", {
                method: "POST",
                body: JSON.stringify(result.data),
            });
            onSignup(user);
        } catch (err) {
            if (err instanceof Error && err.message === "409") {
                setFieldErrors({
                    email: "Já existe uma conta com esse email",
                });
            } else {
                setFormError("Não foi possível criar a conta. Tente de novo.");
            }
        } finally {
            setSaving(false);
        }
    }

    return (
        <section className="flex min-h-screen flex-col items-center justify-center bg-background p-4">
            <div className="w-full max-w-md rounded-card border border-border bg-surface p-6 shadow-sm">
                <h2 className="mb-7 text-base font-bold">Criar conta</h2>
                <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                    <label className="flex flex-col gap-2 text-sm">
                        Seu nome
                        <input
                            type="text"
                            autoComplete="name"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            className="min-h-11 rounded-lg border border-border px-3"
                        />
                        {fieldErrors.name && (
                            <span className="text-sm text-danger">
                                {fieldErrors.name}
                            </span>
                        )}
                    </label>
                    <label className="flex flex-col gap-2 text-sm">
                        Email
                        <input
                            type="email"
                            autoComplete="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className="min-h-11 rounded-lg border border-border px-3"
                        />
                        {fieldErrors.email && (
                            <span className="text-sm text-danger">
                                {fieldErrors.email}
                            </span>
                        )}
                    </label>
                    <label className="flex flex-col gap-2 text-sm">
                        Senha
                        <input
                            type="password"
                            autoComplete="new-password"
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
                    <label className="flex flex-col gap-2 text-sm">
                        Nome da farmácia
                        <input
                            type="text"
                            autoComplete="organization"
                            value={pharmacyName}
                            onChange={(e) => setPharmacyName(e.target.value)}
                            className="min-h-11 rounded-lg border border-border px-3"
                        />
                        {fieldErrors.pharmacyName && (
                            <span className="text-sm text-danger">
                                {fieldErrors.pharmacyName}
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
                        {saving ? "Criando..." : "Criar conta"}
                    </button>
                    <button
                        type="button"
                        onClick={onBackToLogin}
                        className="cursor-pointer text-sm text-muted"
                    >
                        Já tenho conta
                    </button>
                </form>
            </div>
        </section>
    );
}
