import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { createHash, randomBytes } from 'node:crypto';
import { TokenRepository } from '../repositories/token.repository.ts';

const REFRESH_TOKEN_TTL_SECONDS = 7 * 24 * 60 * 60;
const EMAIL_VERIFICATION_TOKEN_TTL_MS = 60 * 60 * 1000;

@Injectable()
export class TokenService {
    constructor(
        private readonly jwtService: JwtService,
        private readonly tokenRepository: TokenRepository,
    ) {}

    /**
     * 이메일 인증용 일회성 토큰과 저장할 해시, 만료 시각을 생성한다.
     */
    createEmailVerificationToken(): { token: string; tokenHash: string; expiresAt: Date } {
        const token = randomBytes(32).toString('hex');
        const expiresAt = new Date(Date.now() + EMAIL_VERIFICATION_TOKEN_TTL_MS);
        return { token, tokenHash: this.hashOpaqueToken(token), expiresAt };
    }

    /**
     * 원본 토큰 문자열의 SHA-256 해시를 16진수로 반환한다.
     */
    hashOpaqueToken(token: string): string {
        return createHash('sha256').update(token).digest('hex');
    }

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

    /**
     * 리프레시 토큰을 생성하고 해시와 만료 시각을 저장한 뒤 원본을 반환한다.
     */
    async issueRefreshToken(userId: string): Promise<{ token: string; expiresAt: Date }> {
        const { token, expiresAt, tokenHash } = this.createRefreshToken();
        await this.tokenRepository.createRefreshToken({ userId, tokenHash, expiresAt });

        return { token, expiresAt };
    }

    /**
     * 기존 리프레시 토큰을 한 번만 사용하여 새로운 토큰 쌍을 발급한다.
     */
    async rotateTokens(refreshToken: string): Promise<{ accessToken: string; refreshToken: { token: string; expiresAt: Date } }> {
        const next = this.createRefreshToken();
        const currentTokenHash = this.hashOpaqueToken(refreshToken);
        const accessToken = await this.tokenRepository.rotateRefreshToken(
            currentTokenHash,
            { tokenHash: next.tokenHash, expiresAt: next.expiresAt },
            (userId) => this.issueAccessToken(userId),
        );

        if (accessToken === null) {
            throw new UnauthorizedException('유효하지 않거나 만료된 리프레시 토큰입니다.');
        }

        return { accessToken, refreshToken: { token: next.token, expiresAt: next.expiresAt } };
    }

    /**
     * 로그아웃 요청에 포함된 리프레시 토큰을 폐기한다.
     */
    async revokeRefreshToken(refreshToken: string): Promise<void> {
        await this.tokenRepository.revokeRefreshToken(this.hashOpaqueToken(refreshToken));
    }

    private createRefreshToken() {
        const token = randomBytes(32).toString('base64url');
        const expiresAt = new Date(Date.now() + REFRESH_TOKEN_TTL_SECONDS * 1000);
        return { token, expiresAt, tokenHash: this.hashOpaqueToken(token) };
    }
}
