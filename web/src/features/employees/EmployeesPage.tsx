import { useEffect, useState } from "react";
import { api } from "../../shared/api";

interface Employee {
    id: string;
    name: string;
    role: string;
}

type LoadState = "loading" | "ready" | "error";

export function EmployeesPage() {
    const [employees, setEmployees] = useState<Employee[]>([]);
    const [loadState, setLoadState] = useState<LoadState>("loading");

    const [id, setId] = useState("");
    const [name, setName] = useState("");
    const [role, setRole] = useState("");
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
        setSaving(true);
        try {
            await api("/api/employees", {
                method: "POST",
                body: JSON.stringify({ id, name, role }),
            });
            setId("");
            setName("");
            setRole("");
            await loadEmployees();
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
            <h2>Funcionários</h2>
            <form onSubmit={handleSubmit}>
                <label>
                    Matrícula
                    <input
                        value={id}
                        onChange={(e) => setId(e.target.value)}
                        required
                    />
                </label>
                <label>
                    Nome
                    <input
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        required
                    />
                </label>
                <label>
                    Cargo
                    <input
                        value={role}
                        onChange={(e) => setRole(e.target.value)}
                        required
                    />
                </label>
                {formError && <p>{formError}</p>}
                <button type="submit" disabled={saving}>
                    {saving ? "Salvando..." : "Cadastrar"}
                </button>
            </form>
            {loadState === "loading" && <p>Carregando...</p>}
            {loadState === "error" && <p>Erro ao carregar funcionários</p>}
            {loadState === "ready" && employees.length === 0 && (
                <p>Nenhum funcionário cadastrado ainda</p>
            )}
            {loadState === "ready" && employees.length > 0 && (
                <ul>
                    {employees.map((employee) => (
                        <li key={employee.id}>
                            {employee.name} - {employee.role}- {employee.id}
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
}
