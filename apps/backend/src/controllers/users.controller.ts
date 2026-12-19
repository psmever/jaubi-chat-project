import { ApiSuccessResponse } from '@jaubi-chat/api-contract';
import { Controller, Get, Req, UnauthorizedException, UseGuards } from '@nestjs/common';
import { AccessTokenGuard } from '../guards/access-token.guard.ts';
import type { AuthenticatedRequest } from '../guards/access-token.guard.ts';
import { UsersService } from '../services/users.service.ts';

type MeResponse = {
    id: string;
    displayName: string;
    email: string;
};
@Controller({
    path: 'users',
    version: '1',
})
export class UsersController {
    constructor(private readonly usersService: UsersService) {}

    /**
     * 인증된 사용자의 프로필 정보를 조회한다.
     */
    @Get('me')
    @UseGuards(AccessTokenGuard)
    async getMe(@Req() request: AuthenticatedRequest): Promise<ApiSuccessResponse<MeResponse>> {
        const user = await this.usersService.findById(request.userId);

        if (!user || !user.emailVerifiedAt) {
            throw new UnauthorizedException('인증된 사용자 정보를 찾을 수 없습니다.');
        }

        return {
            data: {
                id: user.id,
                displayName: user.displayName,
                email: user.email,
            },
        };
    }
}
