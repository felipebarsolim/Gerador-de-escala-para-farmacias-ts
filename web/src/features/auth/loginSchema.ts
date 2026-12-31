import { z } from "zod";

export const createLoginSchema = z.object({
    email: z.email("Email inválido"),
    password: z.string().min(1, "Senha é obrigatória"),
});

export type LoginInput = z.infer<typeof createLoginSchema>;
