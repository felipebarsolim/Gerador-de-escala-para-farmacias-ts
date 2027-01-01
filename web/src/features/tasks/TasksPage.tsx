import { useEffect, useRef, useState } from "react";
import { api, apiWithoutResponse } from "../../shared/api";
import { createTaskSchema, TASK_CATEGORIES } from "./taskSchema";
import { Modal } from "../../shared/Modal";
import { can } from "../../shared/permissions";
import type { AuthUser } from "../auth/types";

interface Task {
    id: number;
    name: string;
    requiredRole: string[];
    expectedDuration: string;
    category: string;
    urgency: string;
    isFinished: boolean;
}

interface Employee {
    id: string;
    role: string;
}

interface TaskPageProps {
    user: AuthUser;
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

export function TasksPage({ user }: TaskPageProps) {
    const [tasks, setTasks] = useState<Task[]>([]);
    const [loadState, setLoadState] = useState<LoadState>("loading");
    const [availableRoles, setAvailableRoles] = useState<string[]>([]);
    const [rolesLoadState, setRolesLoadState] = useState<LoadState>("loading");
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingTask, setEditingTask] = useState<Task | null>(null);
    const [openMenuTaskId, setOpenMenuTaskId] = useState<number | null>(null);
    const [taskToDelete, setTaskToDelete] = useState<Task | null>(null);
    const [deletingTaskId, setDeletingTaskId] = useState<number | null>(null);
    const [actionError, setActionError] = useState<string | null>(null);

    const [name, setName] = useState("");
    const [requiredRole, setRequiredRole] = useState<string[]>([]);
    const [expectedDuration, setExpectedDuration] = useState("");
    const [category, setCategory] = useState("");
    const [urgency, setUrgency] = useState("");

    const [fieldErrors, setFieldErrors] = useState<FieldError>({});
    const [formError, setFormError] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);
    const longPressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const pointerOrigin = useRef<{ x: number; y: number } | null>(null);

    const roleOptions = [
        ...new Set([...availableRoles, ...(editingTask?.requiredRole ?? [])]),
    ].sort((first, second) => first.localeCompare(second));

    function cancelLongPress() {
        if (longPressTimer.current) {
            clearTimeout(longPressTimer.current);
            longPressTimer.current = null;
        }
        pointerOrigin.current = null;
    }

    function startLongPress(
        event: React.PointerEvent<HTMLLIElement>,
        taskId: number,
    ) {
        if (
            (event.pointerType === "mouse" && event.button !== 0) ||
            (event.target instanceof Element && event.target.closest("button"))
        ) {
            return;
        }

        cancelLongPress();
        pointerOrigin.current = { x: event.clientX, y: event.clientY };
        longPressTimer.current = setTimeout(() => {
            setOpenMenuTaskId(taskId);
            longPressTimer.current = null;
            pointerOrigin.current = null;
        }, 500);
    }

    function handlePointerMove(event: React.PointerEvent<HTMLLIElement>) {
        if (!pointerOrigin.current) return;
        const distanceX = Math.abs(event.clientX - pointerOrigin.current.x);
        const distanceY = Math.abs(event.clientY - pointerOrigin.current.y);
        if (distanceX > 10 || distanceY > 10) cancelLongPress();
    }

    function openCreateModal() {
        setEditingTask(null);
        setActionError(null);
        setName("");
        setRequiredRole([]);
        setExpectedDuration("");
        setCategory("");
        setUrgency("");
        setFieldErrors({});
        setFormError(null);
        setIsModalOpen(true);
    }

    function openEditModal(task: Task) {
        setOpenMenuTaskId(null);
        setActionError(null);
        setEditingTask(task);
        setName(task.name);
        setRequiredRole([...task.requiredRole]);
        setExpectedDuration(task.expectedDuration);
        setCategory(task.category);
        setUrgency(task.urgency);
        setFieldErrors({});
        setFormError(null);
        setIsModalOpen(true);
    }

    function closeTaskModal() {
        setIsModalOpen(false);
        setEditingTask(null);
    }

    useEffect(() => {
        return () => {
            if (longPressTimer.current) {
                clearTimeout(longPressTimer.current);
            }
        };
    }, []);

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

        api<Employee[]>("/api/employees")
            .then((employees) => {
                if (!isCurrent) return;
                setAvailableRoles(
                    [
                        ...new Set(employees.map((employee) => employee.role)),
                    ].sort((first, second) => first.localeCompare(second)),
                );
                setRolesLoadState("ready");
            })
            .catch(() => {
                if (isCurrent) setRolesLoadState("error");
            });

        return () => {
            isCurrent = false;
        };
    }, []);

    async function handleSubmit(event: React.SubmitEvent) {
        event.preventDefault();
        setFormError(null);
        setFieldErrors({});

        const values = {
            name,
            requiredRole,
            expectedDuration,
            urgency,
            category,
        };

        if (editingTask) {
            const changes: Record<string, unknown> = {};
            if (name.trim() !== editingTask.name) changes.name = name;
            if (expectedDuration.trim() !== editingTask.expectedDuration) {
                changes.expectedDuration = expectedDuration;
            }
            if (category !== editingTask.category) changes.category = category;
            if (urgency.trim() !== editingTask.urgency)
                changes.urgency = urgency;

            const currentRoles = new Set(
                requiredRole.map((role) => role.trim()),
            );
            const originalRoles = new Set(
                editingTask.requiredRole.map((role) => role.trim()),
            );
            if (
                currentRoles.size !== originalRoles.size ||
                [...currentRoles].some((role) => !originalRoles.has(role))
            ) {
                changes.requiredRole = requiredRole;
            }

            if (Object.keys(changes).length === 0) {
                closeTaskModal();
                return;
            }

            const result = createTaskSchema.partial().safeParse(changes);
            if (!result.success) {
                const errors: FieldError = {};
                for (const issue of result.error.issues) {
                    const field = issue.path[0] as keyof FieldError;
                    errors[field] ??= issue.message;
                }
                setFieldErrors(errors);
                return;
            }

            setSaving(true);
            try {
                const updatedTask = await api<Task>(
                    `/api/tasks/${editingTask.id}`,
                    {
                        method: "PATCH",
                        body: JSON.stringify(result.data),
                    },
                );
                setTasks((currentTasks) =>
                    currentTasks.map((task) =>
                        task.id === updatedTask.id ? updatedTask : task,
                    ),
                );
                setActionError(null);
                closeTaskModal();
            } catch {
                setFormError(
                    "Não foi possível alterar a tarefa. Verifique os dados",
                );
            } finally {
                setSaving(false);
            }
            return;
        }

        const result = createTaskSchema.safeParse(values);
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
            setRequiredRole([]);
            setCategory("");
            setExpectedDuration("");
            setUrgency("");
            setIsModalOpen(false);
            await loadTasks();
        } catch {
            setFormError(
                "Não foi possível cadastrar tarefa. Verifique os dados",
            );
        } finally {
            setSaving(false);
        }
    }

    async function deleteTask() {
        if (!taskToDelete) return;

        setDeletingTaskId(taskToDelete.id);
        setActionError(null);
        try {
            await apiWithoutResponse(`/api/tasks/${taskToDelete.id}`, {
                method: "DELETE",
            });
            setTasks((currentTasks) =>
                currentTasks.filter((task) => task.id !== taskToDelete.id),
            );
            setTaskToDelete(null);
        } catch {
            setActionError(
                "Não foi possível excluir a tarefa. Tente novamente.",
            );
        } finally {
            setDeletingTaskId(null);
        }
    }

    return (
        <section>
            <h2 className="pr-14 text-base font-bold mb-5 mt-5">Tarefas</h2>
            {can(user, "task:create") && (
                <button
                    aria-label="Criar Tarefa"
                    onClick={openCreateModal}
                    className="absolute flex text-2xl right-4 top-4 h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-primary text-white shadow"
                >
                    <span className="-translate-y-px">+</span>
                </button>
            )}
            {actionError && (
                <p className="mb-3 text-sm text-danger" role="alert">
                    {actionError}
                </p>
            )}
            {loadState === "loading" && <p>Carregando..</p>}
            {loadState === "error" && <p>Erro ao carregar tarefas</p>}
            {loadState === "ready" && tasks.length === 0 && (
                <p>Nenhuma tarefa cadastrada ainda</p>
            )}
            {loadState === "ready" && tasks.length > 0 && (
                <ul className="flex flex-col gap-3">
                    {tasks.map((task) => (
                        <li
                            key={task.id}
                            onPointerDown={(event) =>
                                startLongPress(event, task.id)
                            }
                            onPointerMove={handlePointerMove}
                            onPointerUp={cancelLongPress}
                            onPointerCancel={cancelLongPress}
                            onPointerLeave={cancelLongPress}
                            onContextMenu={(event) => event.preventDefault()}
                            className={`relative touch-pan-y select-none rounded-card p-4 shadow-sm ${URGENCY_BG[task.urgency] ?? "bg-surface"}`}
                        >
                            {can(user, "task:update") && (
                                <button
                                    type="button"
                                    aria-label={`Mais opções para ${task.name}`}
                                    aria-expanded={openMenuTaskId === task.id}
                                    onClick={() =>
                                        setOpenMenuTaskId((currentTaskId) =>
                                            currentTaskId === task.id
                                                ? null
                                                : task.id,
                                        )
                                    }
                                    className="absolute right-2 top-2 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-lg font-bold text-text hover:bg-black/5"
                                >
                                    ⋮
                                </button>
                            )}
                            <p className="text-xs font-semibold text-muted">
                                {task.expectedDuration}h
                            </p>
                            <p className="mt-1 pr-10 text-base font-bold text-text">
                                {task.name}
                            </p>
                            <p className="rounded-card p-2 shadow mt-1 text-sm text-muted">
                                {task.requiredRole.join(", ")} · {task.category}
                            </p>
                            {openMenuTaskId === task.id && (
                                <div
                                    role="group"
                                    aria-label={`Ações para ${task.name}`}
                                    className="absolute right-2 top-12 z-10 flex min-w-36 flex-col overflow-hidden rounded-lg border border-border bg-surface py-1 shadow-lg"
                                >
                                    <button
                                        type="button"
                                        onClick={() => openEditModal(task)}
                                        className="min-h-11 cursor-pointer px-4 text-left text-sm text-text hover:bg-black/5"
                                    >
                                        Alterar
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setOpenMenuTaskId(null);
                                            setActionError(null);
                                            setTaskToDelete(task);
                                        }}
                                        className="min-h-11 cursor-pointer px-4 text-left text-sm text-danger hover:bg-black/5"
                                    >
                                        Deletar
                                    </button>
                                </div>
                            )}
                        </li>
                    ))}
                </ul>
            )}

            {isModalOpen && (
                <Modal
                    title={editingTask ? "Alterar tarefa" : "Nova tarefa"}
                    onClose={closeTaskModal}
                >
                    <form
                        onSubmit={handleSubmit}
                        className="flex max-h-[calc(100vh-10rem)] flex-col gap-4 overflow-y-auto overscroll-contain pr-1"
                    >
                        <label className="flex flex-col gap-1 text-sm">
                            Nome
                            <input
                                autoFocus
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

                        <fieldset className="flex flex-col gap-2 text-sm">
                            <legend className="mb-1">
                                Cargo necessário para realizar
                            </legend>
                            {rolesLoadState === "loading" && (
                                <span className="text-muted">
                                    Carregando cargos...
                                </span>
                            )}
                            {rolesLoadState === "error" && (
                                <span className="text-danger">
                                    Não foi possível carregar os cargos dos
                                    funcionários.
                                </span>
                            )}
                            {rolesLoadState === "ready" &&
                                roleOptions.length === 0 && (
                                    <span className="text-muted">
                                        Cadastre um funcionário para selecionar
                                        um cargo.
                                    </span>
                                )}
                            {roleOptions.map((role) => (
                                <label
                                    key={role}
                                    className="flex min-h-11 items-center gap-3 rounded-lg border border-border px-3"
                                >
                                    <input
                                        type="checkbox"
                                        checked={requiredRole.includes(role)}
                                        onChange={(event) => {
                                            const isSelected =
                                                event.currentTarget.checked;
                                            setRequiredRole((current) =>
                                                isSelected
                                                    ? [...current, role]
                                                    : current.filter(
                                                          (selectedRole) =>
                                                              selectedRole !==
                                                              role,
                                                      ),
                                            );
                                        }}
                                        className="h-4 w-4 accent-primary"
                                    />
                                    {role}
                                </label>
                            ))}
                            {fieldErrors.requiredRole && (
                                <span
                                    className="text-sm text-danger"
                                    role="alert"
                                >
                                    {fieldErrors.requiredRole}
                                </span>
                            )}
                        </fieldset>

                        <label className="flex flex-col gap-1 text-sm">
                            Categoria
                            <select
                                value={category}
                                onChange={(e) => setCategory(e.target.value)}
                                className="min-h-11 rounded-lg border border-border px-3"
                            >
                                <option value="" disabled>
                                    Selecione uma categoria
                                </option>
                                {TASK_CATEGORIES.map((taskCategory) => (
                                    <option
                                        key={taskCategory}
                                        value={taskCategory}
                                    >
                                        {taskCategory.charAt(0).toUpperCase()}
                                        {taskCategory.slice(1)}
                                    </option>
                                ))}
                            </select>
                            {fieldErrors.category && (
                                <span className="text-sm text-danger">
                                    {fieldErrors.category}
                                </span>
                            )}
                        </label>

                        <label className="flex flex-col gap-1 text-sm">
                            Tempo esperado para finalizar (em horas)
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
                            Urgencia (1 a 5)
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
                        {can(user, "task:create") && (
                            <button
                                type="submit"
                                disabled={saving}
                                className="min-h-11 cursor-pointer rounded-lg bg-primary font-semibold text-white disabled:opacity-50"
                            >
                                {saving
                                    ? "Salvando..."
                                    : editingTask
                                      ? "Salvar alterações"
                                      : "Criar"}
                            </button>
                        )}
                    </form>
                </Modal>
            )}

            {can(user, "task:delete") && taskToDelete && (
                <Modal
                    title="Excluir tarefa"
                    onClose={() => {
                        if (deletingTaskId !== taskToDelete.id) {
                            setTaskToDelete(null);
                        }
                    }}
                >
                    <div className="flex flex-col gap-4">
                        <p className="text-sm text-text">
                            Tem certeza de que deseja excluir a tarefa "
                            {taskToDelete.name}"?
                        </p>
                        {actionError && (
                            <p className="text-sm text-danger" role="alert">
                                {actionError}
                            </p>
                        )}
                        <div className="flex justify-end gap-3">
                            <button
                                type="button"
                                disabled={deletingTaskId === taskToDelete.id}
                                onClick={() => setTaskToDelete(null)}
                                className="min-h-11 cursor-pointer rounded-lg border border-border px-4 font-semibold text-text disabled:opacity-50"
                            >
                                Cancelar
                            </button>
                            <button
                                type="button"
                                disabled={deletingTaskId === taskToDelete.id}
                                onClick={deleteTask}
                                className="min-h-11 cursor-pointer rounded-lg bg-danger px-4 font-semibold text-white disabled:opacity-50"
                            >
                                {deletingTaskId === taskToDelete.id
                                    ? "Excluindo..."
                                    : "Excluir"}
                            </button>
                        </div>
                    </div>
                </Modal>
            )}
        </section>
    );
}
