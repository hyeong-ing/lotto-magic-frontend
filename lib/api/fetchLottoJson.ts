const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? '';

function createApiUrl(path: string, sameOrigin: boolean) {
    if (sameOrigin && typeof window !== 'undefined') return path;
    const origin = typeof window === 'undefined'
        ? process.env.LOTTO_API_BASE_URL || API_BASE_URL || 'http://127.0.0.1:8080'
        : API_BASE_URL;
    return `${origin}${path}`;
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

export async function fetchLottoJson(path: string, init?: RequestInit, sameOrigin = false): Promise<unknown> {
    const response = await fetch(createApiUrl(path, sameOrigin), init);
    if (!response.ok) {
        throw new Error(await getErrorMessage(response));
    }

    return response.json();
}
