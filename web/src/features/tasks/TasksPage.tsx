import { useEffect, useState } from "react";
import { api } from "../../shared/api";
import { createTaskSchema } from "./taskSchema";
import { Modal } from "../../shared/Modal";

interface Task {
    id: number;
    name: string;
    requiredRole: string;
    expectedDuration: string;
    category: string;
    urgency: string;
    isFinished: boolean;
}

const URGENCY_BG: Record<string, string> = {
    "1": "bg-urgency-1",
    "2": "bg-urgency-2",
    "3": "bg-urgency-3",
    "4": "bg-urgency-4",
    "5": "bg-urgency-5",
};

type LoadState = "loading" | "ready" | "error";
type FieldError = Partial<
    Record<
        "name" | "requiredRole" | "expectedDuration" | "category" | "urgency",
        string
    >
>;

export function TasksPage() {
    const [tasks, setTasks] = useState<Task[]>([]);
    const [loadState, setLoadState] = useState<LoadState>("loading");
    const [isModalOpen, setIsModalOpen] = useState(false);

    const [name, setName] = useState("");
    const [requiredRole, setRequiredRole] = useState("");
    const [expectedDuration, setExpectedDuration] = useState("");
    const [category, setCategory] = useState("");
    const [urgency, setUrgency] = useState("");

    const [fieldErrors, setFieldErrors] = useState<FieldError>({});
    const [formError, setFormError] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);

    async function loadTasks() {
        try {
            const data = await api<Task[]>("/api/tasks");
            setTasks(data);
            setLoadState("ready");
        } catch {
            setLoadState("error");
        }
    }

    useEffect(() => {
        let isCurrent = true;

        api<Task[]>("/api/tasks")
            .then((data) => {
                if (!isCurrent) return;
                setTasks(data);
                setLoadState("ready");
            })
            .catch(() => {
                if (isCurrent) setLoadState("error");
            });
        return () => {
            isCurrent = false;
        };
    }, []);

    async function handleSubmit(event: React.SubmitEvent) {
        event.preventDefault();
        setFormError(null);

        const result = createTaskSchema.safeParse({
            name,
            requiredRole,
            expectedDuration,
            urgency,
            category,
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
            await api("/api/tasks", {
                method: "POST",
                body: JSON.stringify(result.data),
            });
            setName("");
            setRequiredRole("");
            setCategory("");
            setExpectedDuration("");
            setUrgency("");
            setIsModalOpen(false);
            await loadTasks();
        } catch {
            setFormError(
                "Não foi possível cadastrar funcionário. Verifique os dados",
            );
        } finally {
            setSaving(false);
        }
    }

    return (
        <section>
            <h2 className="pr-14 text-base font-bold mb-5 mt-5">Tarefas</h2>
            <button
                aria-label="Criar Tarefa"
                onClick={() => setIsModalOpen(true)}
                className="absolute flex text-2xl right-4 top-4 h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-primary text-white shadow"
            >
                <span className="-translate-y-px">+</span>
            </button>
            {loadState === "loading" && <p>Carregando..</p>}
            {loadState === "error" && <p>Erro ao carregar funcionários</p>}
            {loadState === "ready" && tasks.length === 0 && (
                <p>Nenhuma tarefa cadastrada ainda</p>
            )}
            {loadState === "ready" && tasks.length > 0 && (
                <ul className="flex flex-col gap-3">
                    {tasks.map((task) => (
                        <li
                            key={task.id}
                            className={`rounded-card p-4 shadow-sm ${URGENCY_BG[task.urgency] ?? "bg-surface"}`}
                        >
                            <p className="text-xs font-semibold text-muted">
                                {task.expectedDuration}h
                            </p>
                            <p className="mt-1 text-base font-bold text-text">
                                {task.name}
                            </p>
                            <p className="rounded-card p-2 shadow mt-1 text-sm text-muted">
                                {task.requiredRole} · {task.category}
                            </p>
                        </li>
                    ))}
                </ul>
            )}

            {isModalOpen && (
                <Modal
                    title="Nova Tarefa"
                    onClose={() => setIsModalOpen(false)}
                >
                    <form
                        onSubmit={handleSubmit}
                        className="flex flex-col gap-4"
                    >
                        <label className="flex flex-col gap-1 text-sm">
                            Nome
                            <input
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

                        <label className="flex flex-col gap-1 text-sm">
                            Cargo necessário
                            <input
                                value={requiredRole}
                                onChange={(e) =>
                                    setRequiredRole(e.target.value)
                                }
                                className="min-h-11 rounded-lg border border-border px-3"
                            />
                            {fieldErrors.requiredRole && (
                                <span className="text-sm text-danger">
                                    {fieldErrors.requiredRole}
                                </span>
                            )}
                        </label>

                        <label className="flex flex-col gap-1 text-sm">
                            Categoria
                            <input
                                value={category}
                                onChange={(e) => setCategory(e.target.value)}
                                className="min-h-11 rounded-lg border border-border px-3"
                            />
                            {fieldErrors.category && (
                                <span className="text-sm text-danger">
                                    {fieldErrors.category}
                                </span>
                            )}
                        </label>

                        <label className="flex flex-col gap-1 text-sm">
                            Tempo esperado
                            <input
                                value={expectedDuration}
                                onChange={(e) =>
                                    setExpectedDuration(e.target.value)
                                }
                                className="min-h-11 rounded-lg border border-border px-3"
                            />
                            {fieldErrors.expectedDuration && (
                                <span className="text-sm text-danger">
                                    {fieldErrors.expectedDuration}
                                </span>
                            )}
                        </label>

                        <label className="flex flex-col gap-1 text-sm">
                            Urgencia
                            <input
                                value={urgency}
                                onChange={(e) => setUrgency(e.target.value)}
                                className="min-h-11 rounded-lg border border-border px-3"
                            />
                            {fieldErrors.urgency && (
                                <span className="text-sm text-danger">
                                    {fieldErrors.urgency}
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
                            {saving ? "Salvando..." : "Criar"}
                        </button>
                    </form>
                </Modal>
            )}
        </section>
    );
}
