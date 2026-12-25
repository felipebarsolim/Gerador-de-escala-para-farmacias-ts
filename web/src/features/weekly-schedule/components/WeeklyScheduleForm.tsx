import { DAY_LABEL, MONTH_LABEL } from "../constants";
import type { WeeklyScheduleFormController } from "../types";

interface WeeklyScheduleFormProps {
    controller: WeeklyScheduleFormController;
}

export function WeeklyScheduleForm({ controller }: WeeklyScheduleFormProps) {
    const {
        month,
        startDay,
        employees,
        fieldsDaysOfWeek,
        formError,
        saving,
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
        <form onSubmit={onSubmit}>
            <div id="header-weekly-schedule-form">
                <label>
                    Mês
                    <select
                        value={month}
                        onChange={(event) =>
                            onMonthChange(Number(event.target.value))
                        }
                    >
                        {MONTH_LABEL.map((label, index) => (
                            <option value={index} key={label}>
                                {label}
                            </option>
                        ))}
                    </select>
                </label>
                <label>
                    Dia
                    <input
                        type="number"
                        min={1}
                        max={31}
                        value={startDay}
                        onChange={(event) =>
                            onStartDayChange(Number(event.target.value))
                        }
                    />
                </label>
            </div>
            {fieldsDaysOfWeek.map((dayField) => (
                <div
                    id={`body-weekly-schedule-form-${dayField.id}`}
                    key={dayField.id}
                    style={{
                        border: "3px solid #ccc",
                        marginBottom: "12px",
                        padding: "12px",
                    }}
                >
                    <div id={`day-of-week-field-${dayField.id}`}>
                        <label>
                            Dia da semana
                            <select
                                value={dayField.dayOfWeek}
                                onChange={(event) =>
                                    onDayOfWeekChange(
                                        dayField.id,
                                        Number(event.target.value),
                                    )
                                }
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
                        >
                            Excluir dia
                        </button>
                    </div>
                    <div>
                        {dayField.employees.map((field) => (
                            <div key={field.id}>
                                <label>
                                    Nome do funcionário
                                    <input
                                        type="text"
                                        required
                                        list={`employee-names-${dayField.id}-${field.id}`}
                                        value={field.employeeName}
                                        onChange={(event) =>
                                            onEmployeeNameChange(
                                                dayField.id,
                                                field.id,
                                                event.target.value,
                                            )
                                        }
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
                                <label>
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
                                    />
                                </label>
                                <button
                                    type="button"
                                    onClick={() =>
                                        onDeleteEmployee(dayField.id, field.id)
                                    }
                                >
                                    Excluir funcionário
                                </button>
                            </div>
                        ))}
                    </div>
                    <button
                        type="button"
                        onClick={() => onAddEmployee(dayField.id)}
                    >
                        Adicionar Funcionário
                    </button>
                </div>
            ))}
            <button type="button" onClick={onAddDay}>
                Adicionar dia da semana
            </button>
            <button type="submit" disabled={saving}>
                {saving ? "Criando..." : "Criar"}
            </button>
            {formError && <p>{formError}</p>}
        </form>
    );
}
