import { Modal } from "../../../shared/Modal";
import { DAY_LABEL, MONTH_LABEL } from "../constants";
import type { WeeklyScheduleFormController } from "../types";

interface WeeklyScheduleFormProps {
    controller: WeeklyScheduleFormController;
    onClose: () => void;
}

export function WeeklyScheduleForm({
    controller,
    onClose,
}: WeeklyScheduleFormProps) {
    const {
        year,
        month,
        startDay,
        employees,
        fieldsDaysOfWeek,
        formError,
        saving,
        onYearChange,
        onMonthChange,
        onStartDayChange,
        onDayOfWeekChange,
        onEmployeeNameChange,
        onEmployeeEntryChange,
        onAddDay,
        onDeleteDay,
        onAddEmployee,
        onDeleteEmployee,
        onSubmit,
    } = controller;

    return (
        <Modal title="Nova escala semanal" onClose={onClose}>
            <form
                onSubmit={onSubmit}
                className="flex max-h-[75vh] flex-col gap-4 overflow-y-auto pr-1"
            >
                <div className="grid grid-cols-2 gap-3">
                    <label className="flex flex-col gap-1 text-sm">
                        Mês
                        <select
                            value={month}
                            onChange={(event) =>
                                onMonthChange(Number(event.target.value))
                            }
                            className="min-h-11 rounded-lg border border-border px-3"
                        >
                            {MONTH_LABEL.map((label, index) => (
                                <option value={index} key={label}>
                                    {label}
                                </option>
                            ))}
                        </select>
                    </label>
                    <label className="flex flex-col gap-1 text-sm">
                        Ano
                        <input
                            type="number"
                            min={1900}
                            max={9999}
                            value={year}
                            onChange={(event) =>
                                onYearChange(Number(event.target.value))
                            }
                            className="min-h-11 rounded-lg border border-border px-3"
                        />
                    </label>
                    <label className="flex flex-col gap-1 text-sm">
                        Dia inicial
                        <input
                            type="number"
                            min={1}
                            max={31}
                            value={startDay}
                            onChange={(event) =>
                                onStartDayChange(Number(event.target.value))
                            }
                            className="min-h-11 rounded-lg border border-border px-3"
                        />
                    </label>
                </div>

                {fieldsDaysOfWeek.map((dayField) => (
                    <div
                        key={dayField.id}
                        className="flex flex-col gap-3 rounded-card border border-border p-3"
                    >
                        <div className="flex items-end gap-2">
                            <label className="flex flex-1 flex-col gap-1 text-sm">
                                Dia da semana
                                <select
                                    value={dayField.dayOfWeek}
                                    onChange={(event) =>
                                        onDayOfWeekChange(
                                            dayField.id,
                                            Number(event.target.value),
                                        )
                                    }
                                    className="min-h-11 rounded-lg border border-border px-3"
                                >
                                    {DAY_LABEL.map((label, index) => (
                                        <option value={index} key={label}>
                                            {label}
                                        </option>
                                    ))}
                                </select>
                            </label>
                            <button
                                type="button"
                                onClick={() => onDeleteDay(dayField.id)}
                                className="min-h-11 cursor-pointer px-2 text-sm text-danger"
                            >
                                Excluir dia
                            </button>
                        </div>

                        {dayField.employees.map((field) => (
                            <div
                                key={field.id}
                                className="flex flex-col gap-3 rounded-lg bg-background p-3"
                            >
                                <label className="flex flex-col gap-1 text-sm">
                                    Nome do funcionário
                                    <input
                                        type="text"
                                        list={`employee-names-${dayField.id}-${field.id}`}
                                        value={field.employeeName}
                                        onChange={(event) =>
                                            onEmployeeNameChange(
                                                dayField.id,
                                                field.id,
                                                event.target.value,
                                            )
                                        }
                                        className="min-h-11 rounded-lg border border-border bg-surface px-3"
                                    />
                                    <datalist
                                        id={`employee-names-${dayField.id}-${field.id}`}
                                    >
                                        {employees.map((employee) => (
                                            <option
                                                key={employee.id}
                                                value={employee.name}
                                            >
                                                {employee.role}
                                            </option>
                                        ))}
                                    </datalist>
                                </label>
                                <label className="flex flex-col gap-1 text-sm">
                                    Horário de entrada
                                    <input
                                        type="number"
                                        min={7}
                                        max={14}
                                        step={1}
                                        value={field.entry}
                                        onChange={(event) =>
                                            onEmployeeEntryChange(
                                                dayField.id,
                                                field.id,
                                                Number(event.target.value),
                                            )
                                        }
                                        className="min-h-11 rounded-lg border border-border bg-surface px-3"
                                    />
                                </label>
                                <button
                                    type="button"
                                    onClick={() =>
                                        onDeleteEmployee(dayField.id, field.id)
                                    }
                                    className="min-h-11 cursor-pointer self-start text-sm text-danger"
                                >
                                    Excluir funcionário
                                </button>
                            </div>
                        ))}

                        <button
                            type="button"
                            onClick={() => onAddEmployee(dayField.id)}
                            className="min-h-11 cursor-pointer self-start rounded-lg border border-border px-3 text-sm font-semibold text-primary"
                        >
                            Adicionar funcionário
                        </button>
                    </div>
                ))}

                <button
                    type="button"
                    onClick={onAddDay}
                    className="min-h-11 cursor-pointer rounded-lg border border-border px-3 text-sm font-semibold text-primary"
                >
                    Adicionar dia da semana
                </button>
                {formError && <p className="text-sm text-danger">{formError}</p>}
                <button
                    type="submit"
                    disabled={saving}
                    className="min-h-11 cursor-pointer rounded-lg bg-primary font-semibold text-white disabled:opacity-50"
                >
                    {saving ? "Criando..." : "Criar escala semanal"}
                </button>
            </form>
        </Modal>
    );
}
