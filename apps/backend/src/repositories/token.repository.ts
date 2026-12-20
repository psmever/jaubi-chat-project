import { Injectable } from '@nestjs/common';
import { PrismaService } from '../infrastructure/prisma/prisma.service.ts';

type RefreshTokenInput = { tokenHash: string; expiresAt: Date };

@Injectable()
export class TokenRepository {
    constructor(private readonly prismaService: PrismaService) {}

    /**
     * 리프레시 토큰의 해시와 만료 시각을 저장한다.
     */
    createRefreshToken(input: RefreshTokenInput & { userId: string }) {
        return this.prismaService.refreshToken.create({
            data: input,
            select: { id: true },
        });
    }

    /**
     * 리프레시 토큰을 폐기하며, 이미 폐기된 토큰은 그대로 처리한다.
     */
    revokeRefreshToken(tokenHash: string) {
        return this.prismaService.refreshToken.updateMany({
            where: { tokenHash, revokedAt: null },
            data: { revokedAt: new Date() },
        });
    }

    /**
     * 유효한 기존 토큰을 원자적으로 폐기하고 새 토큰을 저장한다.
     * 액세스 토큰 발급까지 성공한 경우에만 트랜잭션을 완료한다.
     */
    rotateRefreshToken(
        currentTokenHash: string,
        nextToken: RefreshTokenInput,
        issueAccessToken: (userId: string) => Promise<string>,
    ): Promise<string | null> {
        return this.prismaService.$transaction(async (transaction) => {
            const current = await transaction.refreshToken.findUnique({
                where: { tokenHash: currentTokenHash },
                select: { id: true, userId: true },
            });

            if (!current) {
                return null;
            }

            const now = new Date();
            const consumed = await transaction.refreshToken.updateMany({
                where: {
                    id: current.id,
                    revokedAt: null,
                    expiresAt: { gt: now },
                    user: { emailVerifiedAt: { not: null } },
                },
                data: { revokedAt: now },
            });

            if (consumed.count !== 1) {
                return null;
            }

            await transaction.refreshToken.create({
                data: { ...nextToken, userId: current.userId },
                select: { id: true },
            });

            return issueAccessToken(current.userId);
        });
    }
}
