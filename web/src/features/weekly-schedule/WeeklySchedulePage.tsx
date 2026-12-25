import { WeeklyScheduleForm } from "./components/WeeklyScheduleForm";
import { WeeklyScheduleList } from "./components/WeeklyScheduleList";
import { useWeeklySchedule } from "./hooks/useWeeklySchedule";

export function WeeklySchedulePage() {
    const controller = useWeeklySchedule();

    return (
        <section>
            <h2>Escala Semanal</h2>
            <WeeklyScheduleForm controller={controller} />
            <WeeklyScheduleList
                loadState={controller.loadState}
                schedules={controller.weeklySchedules}
                employees={controller.employees}
            />
        </section>
    );
}
