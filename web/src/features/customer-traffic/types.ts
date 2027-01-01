import type { FormEvent } from "react";
import type {
    CustomerTrafficFormField,
    CustomerTrafficValidationErrors,
} from "./customerTrafficSchema";
import type { AuthUser } from "../auth/types";

export interface CustomerTraffic {
    id: number;
    dayOfWeek: number;
    hour: number;
    customerVolume: number;
}

export interface CustomerTrafficField extends CustomerTrafficFormField {
    id: number;
}

export type LoadState = "loading" | "ready" | "error";

export interface CustomerTrafficFormController {
    customerTraffic: CustomerTraffic[];
    loadState: LoadState;
    entries: CustomerTrafficField[];
    fieldErrors: CustomerTrafficValidationErrors;
    formError: string | null;
    saving: boolean;
    onFieldChange(
        entryId: number,
        field: keyof CustomerTrafficFormField,
        value: string,
    ): void;
    onAddEntry(): number;
    onDeleteEntry(entryId: number): void;
    onSubmit(event: FormEvent<HTMLFormElement>): void | Promise<void>;
}

export interface CustomerTrafficPageProps {
    user: AuthUser;
}
