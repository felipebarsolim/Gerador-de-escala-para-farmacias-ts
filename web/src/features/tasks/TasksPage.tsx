import { useEffect, useState } from "react";
import { api } from "../../shared/api";

interface Task {
    id: number;
    name: string;
    requiredRole: string;
    expectedDuration: string;
    category: string;
    urgency: string;
    isFinished: boolean;
}

type LoadState = "loading" | "ready" | "error";

export function TasksPage() {
    const [tasks, setTasks] = useState<Task[]>([]);
    const [loadState, setLoadState] = useState<LoadState>("loading");

    const [name, setName] = useState("");
    const [requiredRole, setRequiredRole] = useState("");
    const [expectedDuration, setExpectedDuration] = useState("");
    const [urgency, setUrgency] = useState("");
    const [category, setCategory] = useState("");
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
            .then((tasksData) => {
                if (!isCurrent) return;
                setTasks(tasksData);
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
        setSaving(true);
        try {
            await api("/api/tasks", {
                method: "POST",
                body: JSON.stringify({
                    name,
                    requiredRole,
                    expectedDuration,
                    category,
                    urgency,
                }),
            });
            setName("");
            setRequiredRole("");
            setExpectedDuration("");
            setUrgency("");
            setCategory("");
            await loadTasks();
        } catch {
            setFormError(
                "não foi possivel criar uma nova tarefa. Verifique os dados",
            );
        } finally {
            setSaving(false);
        }
    }

    return (
        <section>
            <h2>Tarefas</h2>
            <form onSubmit={handleSubmit}>
                <label>
                    Nome
                    <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                    />
                </label>
                <label>
                    Categoria
                    <input
                        type="text"
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                    />
                </label>
                <label>
                    Cargo necessário
                    <input
                        type="text"
                        value={requiredRole}
                        onChange={(e) => setRequiredRole(e.target.value)}
                    />
                </label>
                <label>
                    Tempo Esperado
                    <input
                        type="text"
                        value={expectedDuration}
                        onChange={(e) => setExpectedDuration(e.target.value)}
                    />
                </label>
                <label>
                    Urgencia
                    <input
                        type="text"
                        value={urgency}
                        onChange={(e) => setUrgency(e.target.value)}
                    />
                </label>
                {formError && <p>{formError}</p>}
                <button type="submit" disabled={saving}>
                    {saving ? "Salvando..." : "Cadastrar"}
                </button>
            </form>

            {loadState === "loading" && <p>Carregando...</p>}
            {loadState === "error" && <p>Erro ao carregar tarefas</p>}
            {loadState === "ready" && tasks.length === 0 && (
                <p>Nenhuma tarefa criada</p>
            )}
            {loadState === "ready" && tasks.length > 0 && (
                <ul>
                    {tasks.map((task) => (
                        <li key={task.id}>
                            {task.name} - {task.category} - {task.requiredRole}{" "}
                            - {task.expectedDuration} - {task.urgency} -{" "}
                            {task.isFinished ? "finalizada" : "pendente"}
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
}
