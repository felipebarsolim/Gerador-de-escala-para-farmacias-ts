import { z } from "zod";

export const createServiceScheduleSchema = z
    .object({
        startDay: z.number().int().min(0).max(6),
        finalDay: z.number().int().min(0).max(6),
    })
    .refine(({ startDay, finalDay }) => finalDay >= startDay, {
        path: ["finalDay"],
        error: "o dia final não pode ser antes do dia inicial",
    });

export type createServiceScheduleInput = z.infer<
    typeof createServiceScheduleSchema
>;
