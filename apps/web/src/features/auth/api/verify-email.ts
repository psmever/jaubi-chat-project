import type { ApiSuccessResponse } from '@jaubi-chat/api-contract';
import { apiRequest } from '../../../shared/api/api-client';

export async function verifyEmail(token: string): Promise<ApiSuccessResponse<null>> {
    return await apiRequest<ApiSuccessResponse<null>>('/auth/email/verify', {
        method: 'POST',
        body: JSON.stringify({ token }),
    });
}
