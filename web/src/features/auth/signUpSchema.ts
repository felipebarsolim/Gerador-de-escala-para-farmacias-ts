import { z } from "zod";

export const createSignUpSchema = z.object({
    name: z.string().trim().min(2, "Nome precisa de pelo menos 2 caracteres"),
    email: z.email("email inválido"),
    password: z.string().min(8, "Senha precisa de pelo menos 8 caracteres"),
    pharmacyName: z
        .string()
        .trim()
        .min(2, "Nome da farmácia precisa de pelo menos 2 caracteres"),
});

export type createSignUpInput = z.infer<typeof createSignUpSchema>;
