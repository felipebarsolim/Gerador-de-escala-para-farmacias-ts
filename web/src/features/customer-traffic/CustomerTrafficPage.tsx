import { useEffect, useState } from "react";
import { api } from "../../shared/api";

interface CustomerTraffic {
    id: number;
    dayOfWeek: number;
    hour: number;
    customerVolume: number;
}

const DAY_LABEL = [
    "Domingo",
    "Segunda-feira",
    "Terça-feira",
    "Quarta-feira",
    "Quinta-feira",
    "Sexta-feira",
    "Sábado",
] as const;

type LoadState = "loading" | "ready" | "error";

export function CustomerTrafficPage() {
    const [customerTraffic, setCustomerTraffic] = useState<CustomerTraffic[]>(
        [],
    );
    const [loadState, setLoadState] = useState<LoadState>("loading");

    const [dayOfWeek, setDayOfWeek] = useState<number>(0);
    const [customerVolume, setCustomerVolume] = useState<number>(0);
    const [hour, setHour] = useState<number>(7);
    const [formError, setFormError] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);

    async function loadCustomerTraffic() {
        try {
            const data = await api<CustomerTraffic[]>("/api/customer-traffic");
            const orderedTraffic = [...data].sort(
                (a, b) => a.dayOfWeek - b.dayOfWeek || a.hour - b.hour,
            );
            setCustomerTraffic(orderedTraffic);
            setLoadState("ready");
        } catch {
            setLoadState("error");
        }
    }

    useEffect(() => {
        loadCustomerTraffic();
    }, []);

    async function handleSubmit(event: React.SubmitEvent) {
        event.preventDefault();
        setFormError(null);
        setSaving(true);
        try {
            await api("/api/customer-traffic", {
                method: "POST",
                body: JSON.stringify([
                    {
                        dayOfWeek,
                        hour,
                        customerVolume,
                    },
                ]),
            });
            setDayOfWeek(0);
            setCustomerVolume(0);
            setHour(7);
            await loadCustomerTraffic();
        } catch {
            setFormError(
                "Não foi possivel criar novo tráfego de clientes. Verifique os dados",
            );
        } finally {
            setSaving(false);
        }
    }

    return (
        <section>
            <h2>Tráfego de clientes</h2>
            <form onSubmit={handleSubmit}>
                <label>
                    Dia da semana
                    <select
                        value={dayOfWeek}
                        onChange={(e) => {
                            const value = e.target.value;
                            const index = (
                                DAY_LABEL as readonly string[]
                            ).indexOf(value);
                            if (index === -1) return;
                            setDayOfWeek(index);
                        }}
                    >
                        {DAY_LABEL.map((label, index) => (
                            <option value={index} key={index}>
                                {label}
                            </option>
                        ))}
                    </select>
                </label>
                <label>
                    Hora
                    <input
                        type="text"
                        value={hour}
                        onChange={(e) => setHour(Number(e.target.value))}
                    />
                </label>
                <label>
                    Volume de clientes
                    <input
                        type="text"
                        value={customerVolume}
                        onChange={(e) =>
                            setCustomerVolume(Number(e.target.value))
                        }
                    />
                </label>
                {formError && <p>{formError}</p>}
                <button type="submit" disabled={saving}>
                    {saving ? "Salvando..." : "Criar"}
                </button>
            </form>

            {loadState === "loading" && <p>Carregando...</p>}
            {loadState === "error" && (
                <p>Erro ao carregar trafego de clientes</p>
            )}
            {loadState === "ready" && customerTraffic.length === 0 && (
                <p>Nenhum dado criado ainda</p>
            )}
            {loadState === "ready" && customerTraffic.length > 0 && (
                <ul>
                    {customerTraffic.map((ct) => (
                        <li key={ct.id}>
                            {DAY_LABEL[ct.dayOfWeek]} - {ct.hour}h -{" "}
                            {ct.customerVolume}
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
}
