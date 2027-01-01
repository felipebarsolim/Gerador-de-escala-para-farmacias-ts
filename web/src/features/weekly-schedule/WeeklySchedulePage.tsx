import { useState } from "react";
import { WeeklyScheduleForm } from "./components/WeeklyScheduleForm";
import { WeeklyScheduleList } from "./components/WeeklyScheduleList";
import { useWeeklySchedule } from "./hooks/useWeeklySchedule";
import type { WeeklyScheduleProps } from "./types";
import { can } from "../../shared/permissions";

export function WeeklySchedulePage({ user }: WeeklyScheduleProps) {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const controller = useWeeklySchedule(() => setIsModalOpen(false));

    return (
        <section>
            <h2 className="mb-5 pr-14 text-base font-bold">Escala Semanal</h2>
            {can(user, "schedule:create") && (
                <button
                    aria-label="Criar escala semanal"
                    onClick={() => setIsModalOpen(true)}
                    className="absolute right-4 top-4 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-primary text-2xl text-white shadow"
                >
                    <span className="-translate-y-px">+</span>
                </button>
            )}
            {isModalOpen && (
                <WeeklyScheduleForm
                    controller={controller}
                    onClose={() => setIsModalOpen(false)}
                />
            )}
            <WeeklyScheduleList
                loadState={controller.loadState}
                schedules={controller.weeklySchedules}
                employees={controller.employees}
            />
        </section>
    );
}
