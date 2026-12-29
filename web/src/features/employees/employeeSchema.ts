import { z } from "zod";

export const createEmployeeSchema = z.object({
    id: z.string().trim().min(1, "Matrícula é obrigatória"),
    name: z.string().trim().min(2, "Nome precisa de pelo menos 2 caracteres"),
    role: z.string().trim().min(1, "Cargo é obrigatório"),
});

export type CreateEmployeeInput = z.infer<typeof createEmployeeSchema>;
