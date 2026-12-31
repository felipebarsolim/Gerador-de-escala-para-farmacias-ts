import { z } from "zod";

export const TASK_CATEGORIES = [
    "execução",
    "financeiro",
    "treinamento",
    "técnica",
] as const;

export const createTaskSchema = z.object({
    name: z.string().trim().min(2, "Nome precisa de pelo menos 2 caracteres"),
    requiredRole: z
        .array(
            z
                .string()
                .trim()
                .min(
                    2,
                    "Cada cargo necessário precisa de pelo menos 2 caracteres",
                ),
        )
        .min(1, "Selecione pelo menos um cargo necessário"),
    expectedDuration: z
        .string()
        .trim()
        .refine(
            (value) => {
                const number = Number(value);
                return Number.isInteger(number) && number > 0;
            },
            { message: "Duração esperada deve ser um número positivo" },
        ),
    urgency: z
        .string()
        .trim()
        .refine(
            (value) => {
                const number = Number(value);
                return Number.isInteger(number) && number >= 1 && number <= 5;
            },
            { message: "Urgencia deve ser um número inteiro de 1 a 5" },
        ),
    category: z.enum(TASK_CATEGORIES, {
        message:
            "Categoria deve ser: execução, financeiro, treinamento, técnica",
    }),
});

export type CreateTaskInput = z.infer<typeof createTaskSchema>;
