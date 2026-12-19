import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

@Injectable()
export class TokenService {
    constructor(private readonly jwtService: JwtService) {}

    /**
     * 사용자 ID를 JWT의 sub 클레임에 담아 액세스 토큰을 발급한다.
     */
    issueAccessToken(userId: string): Promise<string> {
        return this.jwtService.signAsync({ sub: userId });
    }

    /**
     * 액세스 토큰의 서명과 만료 여부를 확인하고 sub의 사용자 ID를 반환한다.
     * 토큰이나 사용자 ID가 유효하지 않으면 401 오류를 발생시킨다.
     */
    async verifyAccessToken(accessToken: string): Promise<string> {
        const { sub } = await this.jwtService.verifyAsync<{ sub?: unknown }>(accessToken).catch(() => {
            throw new UnauthorizedException('유효하지 않거나 만료된 액세스 토큰입니다.');
        });

        if (typeof sub !== 'string' || sub.trim().length === 0) {
            throw new UnauthorizedException('액세스 토큰에 유효한 사용자 ID가 없습니다.');
        }

        return sub;
    }
}
