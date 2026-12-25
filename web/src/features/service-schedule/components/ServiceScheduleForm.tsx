import { DAY_LABEL } from "../constants";
import type { ServiceScheduleFormController } from "../types";

interface ServiceScheduleFormProps {
    controller: ServiceScheduleFormController;
}

export function ServiceScheduleForm({ controller }: ServiceScheduleFormProps) {
    const {
        startDay,
        finalDay,
        saving,
        formError,
        onStartDayChange,
        onFinalDayChange,
        onSubmit,
    } = controller;

    return (
        <form onSubmit={onSubmit}>
            <label>
                Primeiro dia
                <select
                    value={startDay}
                    onChange={(event) =>
                        onStartDayChange(Number(event.target.value))
                    }
                >
                    {DAY_LABEL.map((day, index) => (
                        <option value={index} key={day}>
                            {day}
                        </option>
                    ))}
                </select>
            </label>
            <label>
                Último dia
                <select
                    value={finalDay}
                    onChange={(event) =>
                        onFinalDayChange(Number(event.target.value))
                    }
                >
                    {DAY_LABEL.map((day, index) => (
                        <option value={index} key={day}>
                            {day}
                        </option>
                    ))}
                </select>
            </label>
            <button type="submit" disabled={saving}>
                {saving ? "Gerando..." : "Gerar escala de serviços"}
            </button>
            {formError && <p>{formError}</p>}
        </form>
    );
}
