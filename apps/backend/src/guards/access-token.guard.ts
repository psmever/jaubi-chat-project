import { Injectable, UnauthorizedException } from '@nestjs/common';
import type { CanActivate, ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';
import { TokenService } from '../services/token.service.ts';

export type AuthenticatedRequest = Request & {
    userId: string;
};

@Injectable()
export class AccessTokenGuard implements CanActivate {
    constructor(private readonly tokenService: TokenService) {}

    /**
     * Bearer 토큰을 검증하고 인증된 사용자 ID를 요청에 저장한다.
     */
    async canActivate(context: ExecutionContext): Promise<boolean> {
        const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
        const authorization = request.headers.authorization;
        const match = authorization?.match(/^Bearer[ \t]+(\S+)$/i);

        if (!match) {
            throw new UnauthorizedException('액세스 토큰이 필요합니다.');
        }

        request.userId = await this.tokenService.verifyAccessToken(match[1]);
        return true;
    }
}
