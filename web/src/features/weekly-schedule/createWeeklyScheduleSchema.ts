import { z } from "zod";

const employeeFieldSchema = z.object({
    id: z.number().int().positive(),
    employeeName: z
        .string()
        .trim()
        .min(1, "Informe o nome do funcionário"),
    entry: z
        .number()
        .int()
        .min(7, "Horário de entrada deve ser entre 7h e 14h")
        .max(14, "Horário de entrada deve ser entre 7h e 14h"),
});

const dayOfWeekFieldSchema = z.object({
    id: z.number().int().positive(),
    dayOfWeek: z.number().int().min(0).max(6),
    employees: z
        .array(employeeFieldSchema)
        .min(1, "Adicione pelo menos um funcionário para cada dia"),
});

export const createWeeklyScheduleSchema = z.object({
    year: z
        .number()
        .int()
        .min(1900, "Ano deve estar entre 1900 e 9999")
        .max(9999, "Ano deve estar entre 1900 e 9999"),
    month: z.number().int().min(0).max(11),
    startDay: z
        .number()
        .int()
        .min(1, "Dia inicial deve estar entre 1 e 31")
        .max(31, "Dia inicial deve estar entre 1 e 31"),
    fieldsDaysOfWeek: z
        .array(dayOfWeekFieldSchema)
        .min(1, "Adicione pelo menos um dia à escala"),
}).refine(
    ({ year, month, startDay }) => {
        const date = new Date(Date.UTC(year, month, startDay));
        return (
            date.getUTCFullYear() === year &&
            date.getUTCMonth() === month &&
            date.getUTCDate() === startDay
        );
    },
    {
        path: ["startDay"],
        error: "Dia inicial não existe no mês e ano selecionados",
    },
);

export type CreateWeeklyScheduleInput = z.infer<
    typeof createWeeklyScheduleSchema
>;
