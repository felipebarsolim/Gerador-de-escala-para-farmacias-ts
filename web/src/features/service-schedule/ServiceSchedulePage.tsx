import { useState } from "react";
import { ServiceScheduleList } from "./components/ServiceScheduleList";
import { useServiceSchedule } from "./hooks/useServiceSchedule";
import { ServiceScheduleForm } from "./components/ServiceScheduleForm";
import { can } from "../../shared/permissions";
import type { ServiceSchedulePageProps } from "./types";

export function ServiceSchedulePage({ user }: ServiceSchedulePageProps) {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const controller = useServiceSchedule(() => setIsModalOpen(false));

    return (
        <section>
            <h2 className="pr-14 text-base font-bold mb-5">
                Escala de serviços
            </h2>
            {can(user, "schedule:create") && (
                <button
                    aria-label="Criar Agenda de trabalho"
                    onClick={() => setIsModalOpen(true)}
                    className="absolute flex text-2xl right-4 top-4 h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-primary text-white shadow"
                >
                    <span className="-translate-y-px">+</span>
                </button>
            )}
            {isModalOpen && (
                <ServiceScheduleForm
                    controller={controller}
                    onClose={() => setIsModalOpen(false)}
                />
            )}
            <ServiceScheduleList
                loadState={controller.loadState}
                schedules={controller.serviceSchedules}
                employees={controller.employees}
            />
        </section>
    );
}
