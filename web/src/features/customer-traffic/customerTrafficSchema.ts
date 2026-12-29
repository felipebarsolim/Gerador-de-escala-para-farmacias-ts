import { z } from "zod";

export const createCustomerTrafficSchema = z.object({
    dayOfWeek: z
        .string()
        .trim()
        .refine((value) => {
            const number = Number(value);
            return (
                value !== "" &&
                Number.isInteger(number) &&
                number >= 0 &&
                number <= 6
            );
        }, "Dia da semana deve ser um número inteiro de 0 a 6")
        .transform(Number),
    hour: z
        .string()
        .trim()
        .refine((value) => {
            const number = Number(value);
            return (
                value !== "" &&
                Number.isInteger(number) &&
                number >= 7 &&
                number <= 23
            );
        }, "Hora deve ser um número inteiro de 7 a 23")
        .transform(Number),
    customerVolume: z
        .string()
        .trim()
        .refine((value) => {
            const number = Number(value);
            return (
                value !== "" &&
                Number.isSafeInteger(number) &&
                number >= 0
            );
        }, "Volume de clientes deve ser um número inteiro não negativo")
        .transform(Number),
});

export type CreateCustomerTrafficInput = z.infer<
    typeof createCustomerTrafficSchema
>;
