import { ServiceScheduleForm } from "./components/ServiceScheduleForm";
import { ServiceScheduleList } from "./components/ServiceScheduleList";
import { useServiceSchedule } from "./hooks/useServiceSchedule";

export function ServiceSchedulePage() {
    const controller = useServiceSchedule();

    return (
        <section>
            <h2>Escala de serviços</h2>
            <ServiceScheduleForm controller={controller} />
            <ServiceScheduleList
                loadState={controller.loadState}
                schedules={controller.serviceSchedules}
                employees={controller.employees}
            />
        </section>
    );
}
