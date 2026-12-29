import { useState } from "react";
import { CustomerTrafficPage } from "../features/customer-traffic/CustomerTrafficPage";
import { EmployeesPage } from "../features/employees/EmployeesPage";
import { ServiceSchedulePage } from "../features/service-schedule/ServiceSchedulePage";
import { TasksPage } from "../features/tasks/TasksPage";
import { WeeklySchedulePage } from "../features/weekly-schedule/WeeklySchedulePage";

const ENTITIES = [
    { id: "employees", label: "Funcionários", Page: EmployeesPage },
    { id: "tasks", label: "Tarefas", Page: TasksPage },
    {
        id: "customer-traffic",
        label: "Fluxo de clientes",
        Page: CustomerTrafficPage,
    },
    {
        id: "weekly-schedule",
        label: "Escala semanal",
        Page: WeeklySchedulePage,
    },
    {
        id: "service-schedule",
        label: "Agenda de serviços",
        Page: ServiceSchedulePage,
    },
] as const;

type EntityId = (typeof ENTITIES)[number]["id"];

export function MainShell({ onLogout }: { onLogout: () => void }) {
    const [active, setActive] = useState<EntityId>("employees");
    const ActivePage = ENTITIES.find((entity) => entity.id === active)!.Page;

    return (
        <div className="min-h-screen bg-background text-text font-sans">
            <header className="flex items-center justify-between px-4 pt-8 pb-4">
                <h1 className="text-lg font-bold text-primary-dark">Escalas</h1>
                <button
                    onClick={onLogout}
                    className="cursor-pointer text-sm text-muted min-h-11 px-3"
                >
                    Sair
                </button>
            </header>

            <nav className="flex gap-2 overflow-x-auto px-4 py-5">
                {ENTITIES.map((entity) => (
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

            <main className="px-4 pb-24">
                <section className="rounded-card border border-border bg-surface p-4 mt-3 shadow-sm">
                    <button
                        aria-label="Criar"
                        className="absolute right-6 top-47 flex h-9 w-9 cursor-pointer justify-center rounded-full bg-primary text-2xl text-white shadow"
                    >
                        +
                    </button>
                    <ActivePage />
                </section>
            </main>
        </div>
    );
}
