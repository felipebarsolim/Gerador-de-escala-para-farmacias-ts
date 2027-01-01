import { useState } from "react";
import { api } from "../../shared/api";
import { signUpSchema } from "./signUpSchema";
import type { AuthUser } from "./types";

interface SignupPageProps {
    onSignup: (user: AuthUser) => void;
    onBackToLogin: () => void;
}

type FieldError = Partial<
    Record<
        "name" | "email" | "password" | "pharmacyName" | "inviteCode",
        string
    >
>;

type Mode = "create" | "join";

export function SignupPage({ onSignup, onBackToLogin }: SignupPageProps) {
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [pharmacyName, setPharmacyName] = useState("");
    const [saving, setSaving] = useState(false);
    const [fieldErrors, setFieldErrors] = useState<FieldError>({});
    const [formError, setFormError] = useState<string | null>(null);
    const [mode, setMode] = useState<Mode>("create");
    const [inviteCode, setInviteCode] = useState("");
    const [pendingApproval, setPendingApproval] = useState(false);

    async function handleSubmit(event: React.FormEvent) {
        event.preventDefault();
        setFormError(null);

        const result = signUpSchema.safeParse(
            mode === "create"
                ? { mode, name, email, password, pharmacyName }
                : { mode, name, email, password, inviteCode },
        );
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
            if (result.data.mode === "create") {
                const user = await api<AuthUser>("/api/auth/signup", {
                    method: "POST",
                    body: JSON.stringify(result.data),
                });
                onSignup(user);
            } else {
                await api<{ status: "pending" }>("/api/auth/join", {
                    method: "POST",
                    body: JSON.stringify({
                        name: result.data.name,
                        email: result.data.email,
                        password: result.data.password,
                        inviteCode: result.data.inviteCode,
                    }),
                });
                setPendingApproval(true);
            }
        } catch (err) {
            if (err instanceof Error && err.message === "409") {
                setFieldErrors({
                    email: "Já existe uma conta com esse email",
                });
            } else if (
                err instanceof Error &&
                err.message === "400" &&
                mode === "join"
            ) {
                setFieldErrors({ inviteCode: "Código de convite inválido" });
            } else if (err instanceof Error && err.message === "403") {
                setFormError(
                    "Seu acesso ainda aguarda aprovação do responsável pela farmácia",
                );
            } else {
                setFormError(
                    "Não foi possível enviar o cadastro. Tente novamente.",
                );
            }
        } finally {
            setSaving(false);
        }
    }

    return (
        <section className="flex min-h-screen flex-col items-center justify-center bg-background p-4">
            <div className="w-full max-w-md rounded-card border border-border bg-surface p-6 shadow-sm">
                <h2 className="mb-7 text-base font-bold">Criar conta</h2>
                <div className="flex flex-col gap-2 text-sm mb-3">
                    Você tem um código de convite?
                </div>
                <div className="grid grid-cols-2 gap-2 mb-3">
                    <button
                        type="button"
                        onClick={() => setMode("create")}
                        aria-pressed={mode === "create"}
                        className={`min-h-11 rounded-lg border px-3 ${
                            mode === "create"
                                ? "boder-accent bg-accent/10 font-bold text-sm text-primary"
                                : "border-border text-sm"
                        }`}
                    >
                        Não, criar farmácia
                    </button>
                    <button
                        type="button"
                        onClick={() => setMode("join")}
                        aria-pressed={mode === "join"}
                        className={`min-h-11 rounded-lg border px-3 ${
                            mode === "join"
                                ? "border-accent bg-accent/10 font-bold text-sm text-primary"
                                : "border-border text-sm"
                        }`}
                    >
                        Sim, tenho código
                    </button>
                </div>

                {pendingApproval && (
                    <section className="flex min-h-screen flex-col items-center justify-center bg-background p-4">
                        <div className="w-full max-w-md rounded-card border border-border bg-surface p-6 text-center shadow-sm">
                            <h2 className="mb-3 text-base font-bold">
                                Aguardando aprovação
                            </h2>
                            <p className="mb-6 text-sm">
                                Seu cadastro foi recebido. O responsável pela
                                farmácia precisa aprovar seu acesso antes do
                                primeiro login.
                            </p>
                            <button
                                type="button"
                                onClick={onBackToLogin}
                                className="min-h-11 w-full rounded-lg border border-border px-3"
                            >
                                Voltar para o login
                            </button>
                        </div>
                    </section>
                )}

                {!pendingApproval && (
                    <form
                        onSubmit={handleSubmit}
                        className="flex flex-col gap-4"
                    >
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
                        {mode === "create" ? (
                            <label className="flex flex-col gap-2 text-sm">
                                Nome da farmácia
                                <input
                                    type="text"
                                    autoComplete="organization"
                                    value={pharmacyName}
                                    onChange={(e) =>
                                        setPharmacyName(e.target.value)
                                    }
                                    className="min-h-11 rounded-lg border border-border px-3"
                                />
                                {fieldErrors.pharmacyName && (
                                    <span className="text-sm text-danger">
                                        {fieldErrors.pharmacyName}
                                    </span>
                                )}
                            </label>
                        ) : (
                            <label className="flex flex-col gap-2 text-sm">
                                Código de convite
                                <input
                                    type="text"
                                    autoComplete="off"
                                    autoCapitalize="none"
                                    spellCheck={false}
                                    value={inviteCode}
                                    onChange={(e) =>
                                        setInviteCode(e.target.value)
                                    }
                                    className="min-h-11 rounded-lg border border-border px-3"
                                />
                                {fieldErrors.inviteCode && (
                                    <span className="text-sm text-danger">
                                        {fieldErrors.inviteCode}
                                    </span>
                                )}
                            </label>
                        )}
                        {formError && (
                            <p className="text-sm text-danger">{formError}</p>
                        )}
                        <button
                            type="submit"
                            disabled={saving}
                            className="min-h-11 cursor-pointer rounded-lg bg-primary font-semibold text-white disabled:opacity-50"
                        >
                            {saving
                                ? "Enviando"
                                : mode === "create"
                                  ? "Criar conta"
                                  : "Solicitar acesso"}
                        </button>
                    </form>
                )}
            </div>
        </section>
    );
}
