import { z } from "zod";

export const createLoginSchema = z.object({
    email: z
        .string()
        .trim()
        .min(2, "Email é obrigatório")
        .refine((value) => {
            const requiredCaracters = ["@", ".com"];
            let caractersOk;

            for (const caracter of requiredCaracters) {
                if (!value.includes(caracter)) {
                    caractersOk = false;
                } else caractersOk = true;
            }

            if (!caractersOk) return false;

            const [beforeAtSign, afterAtSign] = value.split("@");
            const emailDot = afterAtSign.split(".");
            if (
                beforeAtSign === "" ||
                emailDot[0] === "" ||
                beforeAtSign.includes(" ") ||
                emailDot[0].includes(" ")
            )
                return false;
            else return true;
        }, "Email inválido"),
    password: z.string().trim().min(1, "Senha é obrigatória"),
});

export type loginInput = z.infer<typeof createLoginSchema>;
