let refreshInFlight: Promise<boolean> | null = null;

const refreshSession = (): Promise<boolean> => {
    if (!refreshInFlight) {
        refreshInFlight = fetch("/api/auth/refresh", {
            method: "POST",
            credentials: "include",
        })
            .then((res) => res.ok)
            .catch(() => false)
            .finally(() => {
                refreshInFlight = null;
            });
    }
    return refreshInFlight;
};

const rawFetch = (path: string, init?: RequestInit): Promise<Response> => {
    return fetch(path, {
        credentials: "include",
        headers: { "Content-type": "application/json" },
        ...init,
    });
};

async function request(path: string, init?: RequestInit): Promise<Response> {
    let res = await rawFetch(path, init);
    const canRefresh = path === "/api/auth/me" || !path.startsWith("/api/auth");
    if (res.status === 401 && canRefresh && (await refreshSession())) {
        res = await rawFetch(path, init);
    }
    if (!res.ok) throw new Error(String(res.status));
    return res;
}

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
    const res = await request(path, init);
    return res.json() as Promise<T>;
}

export async function apiWithoutResponse(
    path: string,
    init?: RequestInit,
): Promise<void> {
    const res = await request(path, init);
    await res.arrayBuffer();
}
