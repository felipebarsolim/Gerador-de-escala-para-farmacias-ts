import { z } from "zod";

const base = {
    name: z.string().trim().min(2, "Nome precisa de pelo menos 2 caracteres"),
    email: z.email("email inválido"),
    password: z.string().min(8, "Senha precisa de pelo menos 8 caracteres"),
};

export const createSignUpSchema = z.object({
    mode: z.literal("create"),
    ...base,
    pharmacyName: z
        .string()
        .trim()
        .min(2, "Nome da farmácia precisa de pelo menos 2 caracteres"),
});

export const joinSignUpSchema = z.object({
    mode: z.literal("join"),
    ...base,
    inviteCode: z.string().trim().min(1, "Informe o código de convite"),
});

export const signUpSchema = z.discriminatedUnion("mode", [
    createSignUpSchema,
    joinSignUpSchema,
]);

export type createSignUpInput = z.infer<typeof createSignUpSchema>;
