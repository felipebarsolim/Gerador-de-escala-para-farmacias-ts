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
                .min(minimum, `${fieldName} deve ser no mínimo ${minimum}`)
                .max(maximum, `${fieldName} deve ser no máximo ${maximum}`),
        );

export const createCustomerTrafficSchema = z.object({
    dayOfWeek: integerString("Dia da semana", 0, 6),
    hour: integerString("Hora", 7, 23),
    customerVolume: integerString(
        "Volume de atendimentos",
        0,
        Number.MAX_SAFE_INTEGER,
    ),
});

export const createCustomerTrafficBatchSchema = z
    .array(createCustomerTrafficSchema)
    .min(1, "Adicione pelo menos um registro de tráfego");

export type CreateCustomerTrafficInput = z.infer<
    typeof createCustomerTrafficSchema
>;

export type CustomerTrafficFormField = z.input<
    typeof createCustomerTrafficSchema
>;

export type CustomerTrafficFieldErrors = Partial<
    Record<keyof CustomerTrafficFormField, string>
>;

export type CustomerTrafficValidationErrors = Record<
    number,
    CustomerTrafficFieldErrors
>;
