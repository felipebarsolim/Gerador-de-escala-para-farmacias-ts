import { useState } from "react";
import { CustomerTrafficForm } from "./components/CustomerTrafficForm";
import { useCustomerTraffic } from "./hooks/useCustomerTraffic";
import type {
    CustomerTrafficPageProps,
    CustomerTraffic as CustomerTrafficRecord,
} from "./types";
import { can } from "../../shared/permissions";

interface HourlyAverage {
    hour: number;
    average: number;
}

const OPERATING_HOURS = Array.from({ length: 17 }, (_, index) => index + 7);

function getHourlyAverages(traffic: CustomerTrafficRecord[]): HourlyAverage[] {
    const totalsByHour = new Map<number, { sum: number; count: number }>();

    for (const entry of traffic) {
        const total = totalsByHour.get(entry.hour) ?? { sum: 0, count: 0 };
        total.sum += entry.customerVolume;
        total.count += 1;
        totalsByHour.set(entry.hour, total);
    }

    return OPERATING_HOURS.map((hour) => {
        const total = totalsByHour.get(hour);
        return {
            hour,
            average: total ? total.sum / total.count : 0,
        };
    });
}

function getBarColor(average: number): string {
    if (average > 30) return "bg-red-500";
    if (average > 20) return "bg-yellow-400";
    return "bg-blue-500";
}

function formatAverage(average: number): string {
    return Number.isInteger(average) ? String(average) : average.toFixed(1);
}

export function CustomerTrafficPage({ user }: CustomerTrafficPageProps) {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const controller = useCustomerTraffic(() => setIsModalOpen(false));
    const { customerTraffic, loadState } = controller;
    const hourlyAverages = getHourlyAverages(customerTraffic);
    const maxAverage = Math.max(
        1,
        ...hourlyAverages.map(({ average }) => average),
    );

    return (
        <section>
            <h2 className="mb-5 pr-14 text-base font-bold">
                Tráfego de clientes
            </h2>
            {can(user, "traffic:create") && (
                <button
                    aria-label="Adicionar tráfego de clientes"
                    onClick={() => setIsModalOpen(true)}
                    className="absolute right-4 top-4 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-primary text-2xl text-white shadow"
                >
                    <span className="-translate-y-px">+</span>
                </button>
            )}
            {isModalOpen && (
                <CustomerTrafficForm
                    controller={controller}
                    onClose={() => setIsModalOpen(false)}
                />
            )}

            <article className="rounded-card border border-border bg-surface p-4 shadow-sm">
                <h3 className="text-sm font-bold text-text">
                    Média de atendimentos por horário
                </h3>

                {loadState === "loading" && (
                    <p className="mt-4 text-sm text-muted">Carregando...</p>
                )}
                {loadState === "error" && (
                    <p className="mt-4 text-sm text-danger">
                        Erro ao carregar tráfego de clientes
                    </p>
                )}
                {loadState === "ready" && customerTraffic.length === 0 && (
                    <p className="mt-4 text-sm text-muted">
                        Nenhum dado de tráfego cadastrado ainda.
                    </p>
                )}

                {loadState === "ready" && customerTraffic.length > 0 && (
                    <>
                        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs text-muted">
                            <span className="inline-flex items-center gap-1">
                                <span className="h-3 w-3 rounded-sm bg-red-500" />
                                Pico (&gt;30)
                            </span>
                            <span className="inline-flex items-center gap-1">
                                <span className="h-3 w-3 rounded-sm bg-yellow-400" />
                                Intermediário (&gt;20)
                            </span>
                            <span className="inline-flex items-center gap-1">
                                <span className="h-3 w-3 rounded-sm bg-blue-500" />
                                Vale (até 20)
                            </span>
                        </div>

                        <div
                            className="mt-5 grid h-48 gap-1"
                            style={{
                                gridTemplateColumns:
                                    "repeat(17, minmax(0, 1fr))",
                            }}
                            role="img"
                            aria-label="Média de atendimentos por horário, das 7 às 23 horas"
                        >
                            {hourlyAverages.map(({ hour, average }) => {
                                const height =
                                    average === 0
                                        ? 0
                                        : Math.max(
                                              (average / maxAverage) * 100,
                                              4,
                                          );

                                return (
                                    <div
                                        key={hour}
                                        className="flex min-w-0 flex-col items-center justify-end"
                                    >
                                        <span className="h-4 max-w-full overflow-hidden text-[9px] leading-4 text-muted">
                                            {formatAverage(average)}
                                        </span>
                                        <div className="flex h-32 w-full items-end justify-center">
                                            <div
                                                className={`w-full max-w-5 rounded-t ${getBarColor(average)}`}
                                                style={{ height: `${height}%` }}
                                            />
                                        </div>
                                        <span className="mt-1 text-[9px] font-medium text-muted">
                                            {hour}h
                                        </span>
                                    </div>
                                );
                            })}
                        </div>
                    </>
                )}
            </article>
        </section>
    );
}
