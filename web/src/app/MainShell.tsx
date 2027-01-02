import { useEffect, useState } from "react";
import { CustomerTrafficPage } from "../features/customer-traffic/CustomerTrafficPage";
import { EmployeesPage } from "../features/employees/EmployeesPage";
import { ServiceSchedulePage } from "../features/service-schedule/ServiceSchedulePage";
import { TasksPage } from "../features/tasks/TasksPage";
import { WeeklySchedulePage } from "../features/weekly-schedule/WeeklySchedulePage";
import type { AuthUser } from "../features/auth/types";
import { can } from "../shared/permissions";
import { PendingUsersPage } from "../features/auth/PendingUsersPage";
import type { PendingUser } from "../features/auth/types";
import { api } from "../shared/api";

const ENTITIES = [
    {
        id: "service-schedule",
        label: "Agenda de serviços",
        Page: ServiceSchedulePage,
    },
    { id: "tasks", label: "Tarefas", Page: TasksPage },
    {
        id: "weekly-schedule",
        label: "Escala semanal",
        Page: WeeklySchedulePage,
    },
    { id: "employees", label: "Funcionários", Page: EmployeesPage },
    {
        id: "customer-traffic",
        label: "Fluxo de clientes",
        Page: CustomerTrafficPage,
    },
] as const;

type EntityId = (typeof ENTITIES)[number]["id"] | "pending-users";

interface MainShellProps {
    user: AuthUser;
    onLogout: () => void;
}

export function MainShell({ user, onLogout }: MainShellProps) {
    const [active, setActive] = useState<EntityId>(ENTITIES[0].id);
    const [hasPendingApprovals, setHasPendingApprovals] = useState(false);
    const [pendingApprovalCheckError, setPendingApprovalCheckError] =
        useState(false);

    const canReviewPending = can(user, "pharmacy:list-pending");
    const entities = canReviewPending
        ? [...ENTITIES, { id: "pending-users", label: "Aprovações" } as const]
        : [...ENTITIES];
    const ActivePage = ENTITIES.find((entity) => entity.id === active)?.Page;

    useEffect(() => {
        if (!canReviewPending || active === "pending-users") return;

        let cancelled = false;
        async function checkPendingApprovals() {
            try {
                const pending = await api<PendingUser[]>(
                    "/api/auth/pending-users",
                );
                if (!cancelled) {
                    setHasPendingApprovals(pending.length > 0);
                    setPendingApprovalCheckError(false);
                }
            } catch {
                if (!cancelled) setPendingApprovalCheckError(false);
            }
        }

        void checkPendingApprovals();
        const interval = window.setInterval(
            () => void checkPendingApprovals(),
            30_000,
        );
        window.addEventListener("focus", checkPendingApprovals);
        return () => {
            cancelled = true;
            window.clearInterval(interval);
            window.removeEventListener("focus", checkPendingApprovals);
        };
    }, [active, canReviewPending]);

    return (
        <div className="min-h-screen bg-background text-text font-sans">
            <header className="flex items-center justify-between px-4 pt-8 pb-4">
                <div>
                    <h1 className="text-lg font-bold text-primary-dark">
                        Olá, {user.name}
                    </h1>
                    <p className="text-sm text-muted">{user.pharmacyName}</p>
                </div>
                <button
                    onClick={onLogout}
                    className="cursor-pointer text-sm text-muted min-h-11 px-3"
                >
                    Sair
                </button>
            </header>

            <div className="px-4">
                {canReviewPending && hasPendingApprovals && (
                    <div
                        role="alert"
                        className="flex w-full items-center gap-3 rounded-card border border-amber-300 bg-amber-100 p-3 text-amber-950"
                    >
                        <svg
                            aria-hidden="true"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            className="size-6 shrink-0"
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M12 9v4m0 4h.01M10.3 3.9 1.8 18.6A2 2 0 0 0 3.5 21h17a2 2 0 0 0 1.7-2.4L13.7 3.9a2 2 0 0 0-3.4 0Z"
                            />
                        </svg>
                        <p className="min-w-0 flex-1 text-sm font-medium">
                            Você tem aprovações de novos usuários pendentes.
                        </p>
                        <button
                            type="button"
                            onClick={() => setActive("pending-users")}
                            className="min-h-11 shrink-0 rounded-lg bg-amber-200 px-3 text-sm font-semibold text-amber-950"
                        >
                            Ver aprovações
                        </button>
                    </div>
                )}
                {canReviewPending && pendingApprovalCheckError && (
                    <p className="mt-2 text-sm text-danger" role="status">
                        Não foi possível verificar as aprovações pendentes.
                    </p>
                )}
            </div>

            <nav className="flex gap-2 overflow-x-auto px-4 py-5">
                {entities.map((entity) => (
                    <button
                        key={entity.id}
                        onClick={() => setActive(entity.id)}
                        className={
                            entity.id === active
                                ? "cursor-pointer shrink-0 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-white"
                                : "cursor-pointer shrink-0 rounded-full px-4 py-2 text-sm text-muted"
                        }
                    >
                        {entity.label}
                    </button>
                ))}
            </nav>

            <main className="flex flex-col gap-10 px-4 pb-24">
                <section className="relative rounded-card border border-border bg-surface p-4 mt-3 shadow-sm">
                    {active === "pending-users" ? (
                        <PendingUsersPage
                            onPendingChange={setHasPendingApprovals}
                        />
                    ) : (
                        ActivePage && <ActivePage user={user} />
                    )}
                </section>
                <footer>
                    <div className="flex flex-col gap-2 ">
                        <p className="text-sm text-muted">@2027</p>
                        <p className="text-sm text-muted">
                            Feito por Felipe barbosa Soares Lima
                        </p>
                    </div>
                </footer>
            </main>
        </div>
    );
}
