import { z } from "zod";

const integerString = (fieldName: string, minimum: number, maximum: number) =>
    z
        .string()
        .trim()
        .min(1, `${fieldName} é obrigatório`)
        .regex(/^\d+$/, `${fieldName} deve ser um número inteiro`)
        .transform(Number)
        .pipe(
            z
                .number()
                .int(`${fieldName} deve ser um número inteiro`)
                .min(
                    minimum,
                    `${fieldName} deve estar entre ${minimum} e ${maximum}`,
                )
                .max(
                    maximum,
                    `${fieldName} deve estar entre ${minimum} e ${maximum}`,
                ),
        );

const employeeFieldSchema = z.object({
    id: z.number().int().positive(),
    employeeName: z.string().trim().min(1, "Informe o nome do funcionário"),
    entry: integerString("Horário de entrada", 7, 14),
});

const dayOfWeekFieldSchema = z.object({
    id: z.number().int().positive(),
    dayOfWeek: z.number().int().min(0).max(6),
    employees: z
        .array(employeeFieldSchema)
        .min(1, "Adicione pelo menos um funcionário para cada dia"),
});

export const createWeeklyScheduleSchema = z
    .object({
        year: integerString("Ano", 1900, 9999),
        month: z.number().int().min(0).max(11),
        startDay: integerString("Dia inicial", 1, 31),
        fieldsDaysOfWeek: z
            .array(dayOfWeekFieldSchema)
            .min(1, "Adicione pelo menos um dia à escala"),
    })
    .refine(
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
