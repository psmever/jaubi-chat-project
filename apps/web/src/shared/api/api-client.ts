import type { ApiErrorResponse } from '@jaubi-chat/api-contract';

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:4001/api/v1';

export class ApiError extends Error {
    constructor(
        public readonly code: string,
        message: string,
        public readonly status: number,
    ) {
        super(message);
        this.name = 'ApiError';
    }
}

export async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
    const response = await fetch(`${API_URL}${path}`, {
        ...init,
        credentials: 'include',
        headers: {
            'Content-Type': 'application/json',
            ...init?.headers,
        },
    });

    if (!response.ok) {
        const body = (await response.json().catch(() => null)) as ApiErrorResponse | null;

        throw new ApiError(
            body?.error.code ?? 'COMMON_UNKNOWN_ERROR',
            body?.error.message ?? '요청을 처리하지 못했습니다.',
            response.status,
        );
    }

    return (await response.json()) as T;
}
