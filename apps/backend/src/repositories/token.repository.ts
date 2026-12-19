import { Injectable } from '@nestjs/common';
import { PrismaService } from '../infrastructure/prisma/prisma.service.ts';

@Injectable()
export class TokenRepository {
    constructor(private readonly prismaService: PrismaService) {}

    /**
     * 리프레시 토큰의 해시와 만료 시각을 저장한다.
     */
    createRefreshToken(input: { userId: string; tokenHash: string; expiresAt: Date }) {
        return this.prismaService.refreshToken.create({
            data: input,
            select: { id: true },
        });
    }
}
