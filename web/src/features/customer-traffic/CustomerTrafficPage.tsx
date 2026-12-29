import { useEffect, useState } from "react";
import { api } from "../../shared/api";
import { Modal } from "../../shared/Modal";
import { createCustomerTrafficSchema } from "./customerTrafficSchema";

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
type FieldError = Partial<
    Record<"dayOfWeek" | "hour" | "customerVolume", string>
>;

export function CustomerTrafficPage() {
    const [customerTraffic, setCustomerTraffic] = useState<CustomerTraffic[]>(
        [],
    );
    const [loadState, setLoadState] = useState<LoadState>("loading");
    const [isModalOpen, setIsModalOpen] = useState(false);

    const [dayOfWeek, setDayOfWeek] = useState("0");
    const [hour, setHour] = useState("7");
    const [customerVolume, setCustomerVolume] = useState("0");

    const [fieldErrors, setFieldErrors] = useState<FieldError>({});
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
        let isCurrent = true;

        api<CustomerTraffic[]>("/api/customer-traffic")
            .then((data) => {
                if (!isCurrent) return;
                const orderedTraffic = [...data].sort(
                    (a, b) => a.dayOfWeek - b.dayOfWeek || a.hour - b.hour,
                );
                setCustomerTraffic(orderedTraffic);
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

        const result = createCustomerTrafficSchema.safeParse({
            dayOfWeek,
            hour,
            customerVolume,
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
            await api("/api/customer-traffic", {
                method: "POST",
                body: JSON.stringify([result.data]),
            });
            setDayOfWeek("0");
            setHour("7");
            setCustomerVolume("0");
            setIsModalOpen(false);
            await loadCustomerTraffic();
        } catch {
            setFormError(
                "Não foi possível cadastrar o tráfego de clientes. Verifique os dados",
            );
        } finally {
            setSaving(false);
        }
    }

    return (
        <section>
            <h2 className="pr-14 text-base font-bold">Tráfego de clientes</h2>
            <button
                aria-label="Criar tráfego de clientes"
                onClick={() => setIsModalOpen(true)}
                className="absolute flex text-2xl right-4 top-4 h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-primary text-white shadow"
            >
                <span className="-translate-y-px">+</span>
            </button>

            {loadState === "loading" && <p>Carregando...</p>}
            {loadState === "error" && (
                <p>Erro ao carregar tráfego de clientes</p>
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

            {isModalOpen && (
                <Modal
                    title="Novo tráfego de clientes"
                    onClose={() => setIsModalOpen(false)}
                >
                    <form
                        onSubmit={handleSubmit}
                        className="flex flex-col gap-4"
                    >
                        <label className="flex flex-col gap-1 text-sm">
                            Dia da semana
                            <select
                                value={dayOfWeek}
                                onChange={(event) =>
                                    setDayOfWeek(event.target.value)
                                }
                                className="min-h-1 rounded-lg border-border px-3"
                            >
                                {DAY_LABEL.map((label, index) => (
                                    <option value={index} key={index}>
                                        {label}
                                    </option>
                                ))}
                            </select>
                            {fieldErrors.dayOfWeek && (
                                <span className="text-sm text-danger">
                                    {fieldErrors.dayOfWeek}
                                </span>
                            )}
                        </label>

                        <label className="flex flex-col gap-1 text-sm">
                            Hora
                            <input
                                type="number"
                                min="7"
                                max="23"
                                step="1"
                                value={hour}
                                onChange={(event) =>
                                    setHour(event.target.value)
                                }
                                className="min-h-1 rounded-lg border-border px-3"
                            />
                            {fieldErrors.hour && (
                                <span className="text-sm text-danger">
                                    {fieldErrors.hour}
                                </span>
                            )}
                        </label>

                        <label className="flex flex-col gap-1 text-sm">
                            Volume de clientes
                            <input
                                type="number"
                                min="0"
                                step="1"
                                value={customerVolume}
                                onChange={(event) =>
                                    setCustomerVolume(event.target.value)
                                }
                                className="min-h-1 rounded-lg border-border px-3"
                            />
                            {fieldErrors.customerVolume && (
                                <span className="text-sm text-danger">
                                    {fieldErrors.customerVolume}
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
