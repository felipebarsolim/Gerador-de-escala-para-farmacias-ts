import { useEffect, useState } from "react";
import { api } from "../../shared/api";
import type { PendingUser } from "./types";

type Role = "editor" | "viewer";

interface PendingUsersPageProps {
    onPendingChange: (hasPending: boolean) => void;
}

export function PendingUsersPage({
    onPendingChange,
}: PendingUsersPageProps) {
    const [pending, setPending] = useState<PendingUser[]>([]);
    const [roles, setRoles] = useState<Record<number, Role>>({});
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [actingId, setActingId] = useState<number | null>(null);
    const [inviteCode, setInviteCode] = useState<string | null>(null);

    useEffect(() => {
        let cancelled = false;
        api<PendingUser[]>("/api/auth/pending-users")
            .then((users) => {
                if (!cancelled) {
                    setPending(users);
                    onPendingChange(users.length > 0);
                }
            })
            .catch(() => {
                if (!cancelled)
                    setError("Não foi possível carregar os pendentes.");
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });
        return () => {
            cancelled = true;
        };
    }, [onPendingChange]);

    async function review(user: PendingUser, decision: "approve" | "reject") {
        setActingId(user.id);
        setError(null);
        try {
            await api(`/api/auth/pending-users/${user.id}`, {
                method: "PATCH",
                body: JSON.stringify({
                    userId: user.id,
                    decision,
                    role: roles[user.id] ?? "viewer",
                }),
            });
            const remaining = pending.filter((item) => item.id !== user.id);
            setPending(remaining);
            onPendingChange(remaining.length > 0);
        } catch {
            setError("Não foi possível concluir. Tente de novo.");
        } finally {
            setActingId(null);
        }
    }

    async function generateInviteCode() {
        setError(null);
        try {
            const result = await api<{ inviteCode: string }>(
                "/api/auth/generate-invite-code",
                { method: "POST", body: JSON.stringify({}) },
            );
            setInviteCode(result.inviteCode);
        } catch {
            setError("Não foi possível gerar o código.");
        }
    }

    if (loading) {
        return <p className="text-sm text-muted">Carregando...</p>;
    }

    return (
        <section className="flex flex-col gap-4">
            <div className="rounded-card border border-border bg-surface p-4">
                <h2 className="mb-2 text-base font-bold">Código de convite</h2>
                <p className="mb-3 text-sm text-muted">
                    Gere um código e passe para quem vai entrar na farmácia.
                    Gerar um novo invalida o anterior.
                </p>
                {inviteCode && (
                    <p className="mb-3 break-all rounded-lg border border-border px-3 py-2 font-mono text-sm">
                        {inviteCode}
                    </p>
                )}
                <button
                    type="button"
                    onClick={generateInviteCode}
                    className="min-h-11 rounded-lg border border-border px-4 text-sm font-semibold"
                >
                    {inviteCode ? "Gerar novo código" : "Gerar código"}
                </button>
            </div>

            <div className="rounded-card border border-border bg-surface p-4">
                <h2 className="mb-3 text-base font-bold">
                    Aguardando aprovação
                </h2>
                {error && <p className="mb-3 text-sm text-danger">{error}</p>}
                {pending.length === 0 ? (
                    <p className="text-sm text-muted">
                        Ninguém aguardando aprovação.
                    </p>
                ) : (
                    <ul className="flex flex-col gap-3">
                        {pending.map((user) => (
                            <li
                                key={user.id}
                                className="flex flex-col gap-2 rounded-lg border border-border p-3"
                            >
                                <div>
                                    <p className="text-sm font-bold">
                                        {user.name}
                                    </p>
                                    <p className="text-sm text-muted">
                                        {user.email}
                                    </p>
                                </div>
                                <label className="flex items-center gap-2 text-sm">
                                    Cargo
                                    <select
                                        value={roles[user.id] ?? "viewer"}
                                        onChange={(e) =>
                                            setRoles((current) => ({
                                                ...current,
                                                [user.id]: e.target
                                                    .value as Role,
                                            }))
                                        }
                                        className="min-h-11 rounded-lg border border-border px-2"
                                    >
                                        <option value="viewer">
                                            Viewer (só leitura)
                                        </option>
                                        <option value="editor">
                                            Editor (pode alterar)
                                        </option>
                                    </select>
                                </label>
                                <div className="grid grid-cols-2 gap-2">
                                    <button
                                        type="button"
                                        disabled={actingId !== null}
                                        onClick={() => review(user, "reject")}
                                        className="min-h-11 rounded-lg border border-border px-3 text-sm font-semibold disabled:opacity-50"
                                    >
                                        Recusar
                                    </button>
                                    <button
                                        type="button"
                                        disabled={actingId !== null}
                                        onClick={() => review(user, "approve")}
                                        className="min-h-11 rounded-lg bg-primary px-3 text-sm font-semibold text-white disabled:opacity-50"
                                    >
                                        Aprovar
                                    </button>
                                </div>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </section>
    );
}
