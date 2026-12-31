import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { api } from "../../../shared/api";
import { createCustomerTrafficBatchSchema } from "../customerTrafficSchema";
import type {
    CustomerTrafficFormField,
    CustomerTrafficValidationErrors,
} from "../customerTrafficSchema";
import type { CustomerTraffic, CustomerTrafficField } from "../types";

function createInitialEntry(id = 1): CustomerTrafficField {
    return {
        id,
        dayOfWeek: "0",
        hour: "7",
        customerVolume: "",
    };
}

export function useCustomerTraffic(onSuccess?: () => void) {
    const [customerTraffic, setCustomerTraffic] = useState<CustomerTraffic[]>(
        [],
    );
    const [loadState, setLoadState] = useState<"loading" | "ready" | "error">(
        "loading",
    );
    const [entries, setEntries] = useState<CustomerTrafficField[]>([
        createInitialEntry(),
    ]);
    const [nextEntryId, setNextEntryId] = useState(2);
    const [fieldErrors, setFieldErrors] =
        useState<CustomerTrafficValidationErrors>({});
    const [formError, setFormError] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        let isCurrent = true;

        api<CustomerTraffic[]>("/api/customer-traffic")
            .then((data) => {
                if (!isCurrent) return;
                setCustomerTraffic(data);
                setLoadState("ready");
            })
            .catch(() => {
                if (isCurrent) setLoadState("error");
            });

        return () => {
            isCurrent = false;
        };
    }, []);

    function onFieldChange(
        entryId: number,
        field: keyof CustomerTrafficFormField,
        value: string,
    ) {
        setEntries((current) =>
            current.map((entry) =>
                entry.id === entryId ? { ...entry, [field]: value } : entry,
            ),
        );
        setFieldErrors((current) => {
            const entryErrors = current[entryId];
            if (!entryErrors?.[field]) return current;

            const updatedEntryErrors = { ...entryErrors };
            delete updatedEntryErrors[field];
            const updatedErrors = { ...current };
            if (Object.keys(updatedEntryErrors).length === 0) {
                delete updatedErrors[entryId];
            } else {
                updatedErrors[entryId] = updatedEntryErrors;
            }
            return updatedErrors;
        });
        setFormError(null);
    }

    function onAddEntry(): number {
        const previousEntry = entries.at(-1);
        const previousHour = Number(previousEntry?.hour);
        const nextHour =
            Number.isInteger(previousHour) && previousHour >= 7
                ? String(Math.min(previousHour + 1, 23))
                : "7";
        const entryId = nextEntryId;
        const newEntry = {
            ...createInitialEntry(entryId),
            dayOfWeek: previousEntry?.dayOfWeek ?? "0",
            hour: nextHour,
        };

        setEntries((current) => [...current, newEntry]);
        setNextEntryId((id) => id + 1);
        setFormError(null);
        return entryId;
    }

    function onDeleteEntry(entryId: number) {
        setEntries((current) =>
            current.filter((entry) => entry.id !== entryId),
        );
        setFieldErrors((current) => {
            const updatedErrors = { ...current };
            delete updatedErrors[entryId];
            return updatedErrors;
        });
        setFormError(null);
    }

    async function onSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setFormError(null);
        setFieldErrors({});

        const result = createCustomerTrafficBatchSchema.safeParse(
            entries.map(({ dayOfWeek, hour, customerVolume }) => ({
                dayOfWeek,
                hour,
                customerVolume,
            })),
        );
        if (!result.success) {
            const validationErrors: CustomerTrafficValidationErrors = {};
            let generalError: string | null = null;

            for (const issue of result.error.issues) {
                const entryIndex = issue.path[0];
                const field = issue.path[1];
                let fieldName: keyof CustomerTrafficFormField | undefined;
                if (field === "dayOfWeek") fieldName = "dayOfWeek";
                if (field === "hour") fieldName = "hour";
                if (field === "customerVolume") fieldName = "customerVolume";

                if (
                    typeof entryIndex === "number" &&
                    entries[entryIndex] &&
                    fieldName
                ) {
                    const entryId = entries[entryIndex].id;
                    validationErrors[entryId] ??= {};
                    validationErrors[entryId][fieldName] ??= issue.message;
                } else {
                    generalError ??= issue.message;
                }
            }

            setFieldErrors(validationErrors);
            setFormError(generalError);
            return;
        }

        setSaving(true);
        try {
            const created = await api<CustomerTraffic[]>(
                "/api/customer-traffic",
                {
                    method: "POST",
                    body: JSON.stringify(result.data),
                },
            );
            setCustomerTraffic((current) => [...current, ...created]);
            setEntries([createInitialEntry()]);
            setNextEntryId(2);
            setFieldErrors({});
            onSuccess?.();
        } catch {
            setFormError(
                "Não foi possível cadastrar o tráfego de clientes. Verifique os dados e tente novamente.",
            );
        } finally {
            setSaving(false);
        }
    }

    return {
        customerTraffic,
        loadState,
        entries,
        fieldErrors,
        formError,
        saving,
        onFieldChange,
        onAddEntry,
        onDeleteEntry,
        onSubmit,
    };
}
