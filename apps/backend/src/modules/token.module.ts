import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { TokenService } from '../services/token.service.ts';
import { AccessTokenGuard } from '../guards/access-token.guard.ts';
import { TokenRepository } from '../repositories/token.repository.ts';

export const ACCESS_TOKEN_TTL_SECONDS = 15 * 60;

@Module({
    imports: [
        JwtModule.registerAsync({
            inject: [ConfigService],
            useFactory: (config: ConfigService) => ({
                secret: config.getOrThrow<string>('JWT_ACCESS_SECRET'),
                signOptions: {
                    algorithm: 'HS256',
                    expiresIn: ACCESS_TOKEN_TTL_SECONDS,
                },
                verifyOptions: {
                    algorithms: ['HS256'],
                },
            }),
        }),
    ],
    providers: [TokenService, AccessTokenGuard, TokenRepository],
    exports: [TokenService, AccessTokenGuard],
})
export class TokenModule {}
