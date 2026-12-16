const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? '';

export function createApiUrl(path: string, sameOrigin = false) {
    if (sameOrigin && typeof window !== 'undefined') return path;
    const origin = typeof window === 'undefined'
        ? process.env.LOTTO_API_BASE_URL || API_BASE_URL || 'http://127.0.0.1:8080'
        : API_BASE_URL;
    return `${origin.replace(/\/$/, '')}${path}`;
}

async function getErrorMessage(response: Response) {
    try {
        const errorBody = await response.json();

        if (
            errorBody &&
            typeof errorBody === 'object' &&
            'message' in errorBody &&
            typeof errorBody.message === 'string'
        ) {
            return errorBody.message;
        }

        return '요청 처리 중 오류가 발생했어요.';
    } catch {
        return '요청 처리 중 오류가 발생했어요.';
    }
}

export class TooManyRequests extends Error {}
export class RequestConflict extends Error {}

export async function fetchLottoJson(path: string, init?: RequestInit, sameOrigin = false): Promise<unknown> {
    const response = await fetch(createApiUrl(path, sameOrigin), init);
    if (response.status === 429) throw new TooManyRequests('요청이 많아요. 잠시 후 다시 시도해 주세요.');
    if (response.status === 409) throw new RequestConflict();
    if (!response.ok) {
        throw new Error(await getErrorMessage(response));
    }

    return response.json();
}
