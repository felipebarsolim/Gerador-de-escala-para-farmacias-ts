import { Modal } from "../../../shared/Modal";
import { DAY_LABEL } from "../constants";
import type { ServiceScheduleFormController } from "../types";

interface ServiceScheduleFormProps {
    controller: ServiceScheduleFormController;
    onClose: () => void;
}

export function ServiceScheduleForm({
    controller,
    onClose,
}: ServiceScheduleFormProps) {
    const {
        startDay,
        finalDay,
        saving,
        formError,
        fieldError,
        onStartDayChange,
        onFinalDayChange,
        onSubmit,
    } = controller;

    return (
        <Modal title="Nova Agenda de serviços" onClose={onClose}>
            <form onSubmit={onSubmit} className="flex flex-col gap-4">
                <label className="flex flex-col gap-1 text-sm">
                    Primeiro dia
                    <select
                        value={startDay}
                        onChange={(e) => {
                            onStartDayChange(Number(e.target.value));
                        }}
                        className="min-h-11 rounded-lg border border-border px-3"
                    >
                        {DAY_LABEL.map((day, index) => (
                            <option value={index} key={day}>
                                {day}
                            </option>
                        ))}
                    </select>
                </label>
                <label className="flex flex-col gap-1 text-sm">
                    Último dia
                    <select
                        value={finalDay}
                        onChange={(event) =>
                            onFinalDayChange(Number(event.target.value))
                        }
                        className="min-h-11 rounded-lg border border-border px-3"
                    >
                        {DAY_LABEL.map((day, index) => (
                            <option value={index} key={day}>
                                {day}
                            </option>
                        ))}
                    </select>
                    {fieldError && (
                        <p className="text-sm text-danger">
                            {fieldError.finalDay}
                        </p>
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
                    {saving ? "Gerando..." : "Gerar escala de serviços"}
                </button>
            </form>
        </Modal>

        // <form onSubmit={onSubmit}>
        //     <label>
        //         Primeiro dia
        //         <select
        //             value={startDay}
        //             onChange={(event) =>
        //                 onStartDayChange(Number(event.target.value))
        //             }
        //         >

        // </form>
    );
}
