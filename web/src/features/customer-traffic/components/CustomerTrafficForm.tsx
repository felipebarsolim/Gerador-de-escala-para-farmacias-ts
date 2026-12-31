import { Modal } from "../../../shared/Modal";
import { DAY_LABEL } from "../constants";
import type { CustomerTrafficFormController } from "../types";

interface CustomerTrafficFormProps {
    controller: CustomerTrafficFormController;
    onClose: () => void;
}

export function CustomerTrafficForm({
    controller,
    onClose,
}: CustomerTrafficFormProps) {
    const {
        entries,
        fieldErrors,
        formError,
        saving,
        onFieldChange,
        onAddEntry,
        onDeleteEntry,
        onSubmit,
    } = controller;

    return (
        <Modal title="Novo tráfego de clientes" onClose={onClose}>
            <form
                onSubmit={onSubmit}
                className="flex max-h-[75vh] flex-col gap-4 overflow-y-auto pr-1"
            >
                {entries.map((entry, index) => (
                    <fieldset
                        key={entry.id}
                        className="flex flex-col gap-3 rounded-card border border-border p-3"
                    >
                        <legend className="px-1 text-sm font-semibold">
                            Registro {index + 1}
                        </legend>
                        <label className="flex flex-col gap-1 text-sm">
                            Dia da semana
                            <select
                                value={entry.dayOfWeek}
                                aria-invalid={Boolean(
                                    fieldErrors[entry.id]?.dayOfWeek,
                                )}
                                aria-describedby={
                                    fieldErrors[entry.id]?.dayOfWeek
                                        ? `traffic-day-error-${entry.id}`
                                        : undefined
                                }
                                onChange={(event) =>
                                    onFieldChange(
                                        entry.id,
                                        "dayOfWeek",
                                        event.target.value,
                                    )
                                }
                                className="min-h-11 rounded-lg border border-border px-3"
                            >
                                {DAY_LABEL.map((day, index) => (
                                    <option value={index} key={day}>
                                        {day}
                                    </option>
                                ))}
                            </select>
                            {fieldErrors[entry.id]?.dayOfWeek && (
                                <span
                                    id={`traffic-day-error-${entry.id}`}
                                    className="text-sm text-danger"
                                    role="alert"
                                >
                                    {fieldErrors[entry.id].dayOfWeek}
                                </span>
                            )}
                        </label>
                        <label className="flex flex-col gap-1 text-sm">
                            Horário
                            <select
                                value={entry.hour}
                                aria-invalid={Boolean(
                                    fieldErrors[entry.id]?.hour,
                                )}
                                aria-describedby={
                                    fieldErrors[entry.id]?.hour
                                        ? `traffic-hour-error-${entry.id}`
                                        : undefined
                                }
                                onChange={(event) =>
                                    onFieldChange(
                                        entry.id,
                                        "hour",
                                        event.target.value,
                                    )
                                }
                                className="min-h-11 rounded-lg border border-border px-3"
                            >
                                {Array.from(
                                    { length: 17 },
                                    (_, index) => index + 7,
                                ).map((hour) => (
                                    <option value={hour} key={hour}>
                                        {hour}:00
                                    </option>
                                ))}
                            </select>
                            {fieldErrors[entry.id]?.hour && (
                                <span
                                    id={`traffic-hour-error-${entry.id}`}
                                    className="text-sm text-danger"
                                    role="alert"
                                >
                                    {fieldErrors[entry.id].hour}
                                </span>
                            )}
                        </label>
                        <label className="flex flex-col gap-1 text-sm">
                            Atendimentos
                            <input
                                type="number"
                                min={0}
                                step={1}
                                value={entry.customerVolume}
                                aria-invalid={Boolean(
                                    fieldErrors[entry.id]?.customerVolume,
                                )}
                                aria-describedby={
                                    fieldErrors[entry.id]?.customerVolume
                                        ? `traffic-volume-error-${entry.id}`
                                        : undefined
                                }
                                onChange={(event) =>
                                    onFieldChange(
                                        entry.id,
                                        "customerVolume",
                                        event.target.value,
                                    )
                                }
                                className="min-h-11 rounded-lg border border-border px-3"
                            />
                            {fieldErrors[entry.id]?.customerVolume && (
                                <span
                                    id={`traffic-volume-error-${entry.id}`}
                                    className="text-sm text-danger"
                                    role="alert"
                                >
                                    {fieldErrors[entry.id].customerVolume}
                                </span>
                            )}
                        </label>
                        <button
                            type="button"
                            onClick={() => onDeleteEntry(entry.id)}
                            className="min-h-11 cursor-pointer self-start text-sm text-danger"
                        >
                            Excluir registro
                        </button>
                    </fieldset>
                ))}

                <button
                    type="button"
                    onClick={onAddEntry}
                    className="min-h-11 cursor-pointer rounded-lg border border-border px-3 text-sm font-semibold text-primary"
                >
                    Adicionar registro
                </button>
                {formError && (
                    <p className="text-sm text-danger">{formError}</p>
                )}
                <button
                    type="submit"
                    disabled={saving}
                    className="min-h-11 cursor-pointer rounded-lg bg-primary font-semibold text-white disabled:opacity-50"
                >
                    {saving ? "Salvando..." : "Enviar lote"}
                </button>
            </form>
        </Modal>
    );
}
