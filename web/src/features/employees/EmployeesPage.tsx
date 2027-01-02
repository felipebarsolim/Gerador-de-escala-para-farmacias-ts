import { useEffect, useState } from "react";
import { createEmployeeSchema } from "./employeeSchema";
import { api } from "../../shared/api";
import { Modal } from "../../shared/Modal";
import { can } from "../../shared/permissions";
import type { AuthUser } from "../auth/types";

interface Employee {
    id: string;
    name: string;
    role: string;
}

interface EmployeesPageProps {
    user: AuthUser;
}

type LoadState = "loading" | "ready" | "error";
type FieldErrors = Partial<Record<"id" | "name" | "role", string>>;

function getRoleStyle(role: string) {
    let hue = 0;
    for (const character of role.trim().toLowerCase()) {
        hue = (hue * 31 + character.charCodeAt(0)) % 360;
    }

    return {
        backgroundColor: `hsl(${hue} 70% 91%)`,
        color: `hsl(${hue} 60% 28%)`,
    };
}

export function EmployeesPage({ user }: EmployeesPageProps) {
    const [employees, setEmployees] = useState<Employee[]>([]);
    const [loadState, setLoadState] = useState<LoadState>("loading");
    const [isModalOpen, setIsModalOpen] = useState(false);

    const [id, setId] = useState("");
    const [name, setName] = useState("");
    const [role, setRole] = useState("");
    const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
    const [formError, setFormError] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);

    async function loadEmployees() {
        try {
            const data = await api<Employee[]>("/api/employees");
            setEmployees(data);
            setLoadState("ready");
        } catch {
            setLoadState("error");
        }
    }

    useEffect(() => {
        let isCurrent = true;

        api<Employee[]>("/api/employees")
            .then((employeesData) => {
                if (!isCurrent) return;
                setEmployees(employeesData);
                setLoadState("ready");
            })
            .catch(() => {
                if (isCurrent) setLoadState("error");
            });

        return () => {
            isCurrent = false;
        };
    }, []);

    async function handleSubmit(event: React.FormEvent) {
        event.preventDefault();
        setFormError(null);

        const result = createEmployeeSchema.safeParse({ id, name, role });
        if (!result.success) {
            const errors: FieldErrors = {};
            for (const issue of result.error.issues) {
                const field = issue.path[0] as keyof FieldErrors;
                errors[field] ??= issue.message;
            }
            setFieldErrors(errors);
            return;
        }
        setFieldErrors({});
        setSaving(true);
        try {
            await api("/api/employees", {
                method: "POST",
                body: JSON.stringify(result.data),
            });
            setId("");
            setName("");
            setRole("");
            setIsModalOpen(false);
            await loadEmployees();
        } catch (err) {
            if (err instanceof Error && err.message === "409") {
                setFormError(
                    "Já existe um funcionário com esse número de matrícula na rede. Escolha outro número",
                );
            } else {
                setFormError(
                    "Não foi possível cadastrar funcionário. Verifique os dados",
                );
            }
        } finally {
            setSaving(false);
        }
    }

    return (
        <section>
            <h2 className="pr-14 text-base font-bold">Funcionários</h2>
            {can(user, "employee:create") && (
                <button
                    aria-label="Criar Funcionário"
                    onClick={() => setIsModalOpen(true)}
                    className="absolute flex text-2xl right-4 top-4 h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-primary text-white shadow"
                >
                    <span className="-translate-y-px">+</span>
                </button>
            )}
            {loadState === "loading" && <p>Carregando...</p>}
            {loadState === "error" && <p>Erro ao carregar funcionários</p>}
            {loadState === "ready" && employees.length === 0 && (
                <p>Nenhum funcionário cadastrado ainda</p>
            )}
            {loadState === "ready" && employees.length > 0 && (
                <ul className="mt-4 flex flex-col gap-3">
                    {employees.map((employee) => (
                        <li
                            key={employee.id}
                            className="rounded-card border border-border bg-surface p-4 shadow-sm"
                        >
                            <p className="text-xs font-medium text-muted">
                                Matrícula: {employee.id}
                            </p>
                            <p className="mt-1 text-base font-bold text-text">
                                {employee.name}
                            </p>
                            <p
                                className="mt-2 inline-flex rounded-full px-3 py-1 text-xs font-semibold"
                                style={getRoleStyle(employee.role)}
                            >
                                {employee.role}
                            </p>
                        </li>
                    ))}
                </ul>
            )}

            {isModalOpen && (
                <Modal
                    title="Novo funcionário"
                    onClose={() => setIsModalOpen(false)}
                >
                    <form
                        onSubmit={handleSubmit}
                        className="flex flex-col gap-4"
                    >
                        <label className="flex flex-col gap-1 text-sm">
                            Matrícula
                            <input
                                value={id}
                                onChange={(e) => setId(e.target.value)}
                                className="min-h-11 rounded-lg border border-border px-3"
                            />
                            {fieldErrors.id && (
                                <span className="text-sm text-danger">
                                    {fieldErrors.id}
                                </span>
                            )}
                        </label>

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
                            Cargo
                            <input
                                value={role}
                                onChange={(e) => setRole(e.target.value)}
                                className="min-h-11 rounded-lg border border-border px-3"
                            />
                            {fieldErrors.role && (
                                <span className="text-sm text-danger">
                                    {fieldErrors.role}
                                </span>
                            )}
                        </label>

                        {formError && (
                            <p className="text-sm text-danger">{formError}</p>
                        )}
                        {can(user, "employee:create") && (
                            <button
                                type="submit"
                                disabled={saving}
                                className="min-h-11 cursor-pointer rounded-lg bg-primary font-semibold text-white disabled:opacity-50"
                            >
                                {saving ? "Salvando..." : "Cadastrar"}
                            </button>
                        )}
                    </form>
                </Modal>
            )}
        </section>
    );
}
