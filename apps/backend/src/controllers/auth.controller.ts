import { ApiSuccessResponse } from '@jaubi-chat/api-contract';
import { Body, Controller, Headers, HttpCode, HttpStatus, Inject, Post, Res, UnauthorizedException } from '@nestjs/common';
import type { CookieOptions, Response } from 'express';
import { RegisterDto } from '../dto/auth/register.dto.ts';
import { VerifyEmailDto } from '../dto/auth/verify-email.dto.ts';
import { AuthService } from '../services/auth.service.ts';
import { MailService } from '../services/mail.service.ts';
import { ApiException } from '../common/http/api-exception.ts';
import { createHash, randomBytes } from 'node:crypto';
import type { ConfigType } from '@nestjs/config';
import { appConfig } from '../config/app.config.ts';
import { AuthRepository } from '../repositories/auth.repository.ts';
import { isPrismaUniqueConstraintError } from '../common/prisma/prisma-error.ts';
import { Logger } from '@nestjs/common';
import { LoginDto } from '../dto/auth/login.dto.ts';
import { TokenService } from '../services/token.service.ts';
import { ACCESS_TOKEN_TTL_SECONDS } from '../modules/token.module.ts';

@Controller({
    path: 'auth',
    version: '1',
})
export class AuthController {
    private readonly logger = new Logger(AuthController.name);

    constructor(
        private readonly authService: AuthService,
        private readonly authRepository: AuthRepository,
        private readonly mailService: MailService,
        private readonly tokenService: TokenService,

        @Inject(appConfig.KEY)
        private readonly config: ConfigType<typeof appConfig>,
    ) {}

    /**
     * 신규 사용자와 이메일 인증 토큰을 저장한 뒤 인증 메일을 발송한다.
     * 로컬 환경에서는 API 응답에 원본 인증 토큰을 포함한다.
     */
    @Post('register')
    async register(
        @Body() body: RegisterDto,
    ): Promise<ApiSuccessResponse<{ id: string; email: string; displayName: string; verificationToken?: string }>> {
        const isLocal = this.config.nodeEnv === 'local';
        const emailExists = await this.authService.existsUserEmail(body.email);

        if (emailExists) {
            throw new ApiException('AUTH_EMAIL_ALREADY_EXISTS', '이미 사용 중인 이메일입니다.', HttpStatus.CONFLICT);
        }

        const hashPassword = await this.authService.hashPassword(body.password);

        const verificationToken = randomBytes(32).toString('hex');

        const tokenHash = createHash('sha256').update(verificationToken).digest('hex');

        const tokenExpiresAt = new Date(Date.now() + 60 * 60 * 1000);

        const verificationUrl = new URL('/auth/email/verify', this.config.frontendUrl);
        verificationUrl.searchParams.set('token', verificationToken);

        try {
            const createdUser = await this.authRepository.createUserWithVerificationToken({
                email: body.email,
                displayName: body.displayName,
                passwordHash: hashPassword,
                tokenHash: tokenHash,
                tokenExpiresAt: tokenExpiresAt,
            });

            /**
             * TODO: 프런트엔드 이메일 인증 화면 구현 시 인증 메일 재발송 API를 추가한다.
             * 미인증 사용자의 재요청과 SMTP 발송 실패를 처리하고,
             * 새 인증 메일 발송 성공 후 기존 미사용 토큰을 폐기한다.
             */
            await this.mailService.sendVerificationEmail(body.email, verificationUrl.toString());

            if (isLocal) {
                return {
                    message: '회원가입이 완료되었습니다.',
                    data: {
                        id: createdUser.id,
                        email: createdUser.email,
                        displayName: createdUser.displayName,
                        verificationToken: verificationToken.toString(),
                    },
                };
            }

            return {
                message: '회원가입이 완료되었습니다.',
                data: {
                    id: createdUser.id,
                    email: createdUser.email,
                    displayName: createdUser.displayName,
                },
            };
        } catch (error: unknown) {
            if (isPrismaUniqueConstraintError(error, ['users_email_key', 'email'])) {
                throw this.createEmailAlreadyExistsException();
            }

            throw error;
        }
    }

    private createEmailAlreadyExistsException(): ApiException {
        return new ApiException('AUTH_EMAIL_ALREADY_EXISTS', '이미 사용 중인 이메일입니다.', HttpStatus.CONFLICT);
    }

    /**
     * 요청받은 원본 인증 토큰을 검증하여 사용자의 이메일 인증을 완료한다.
     */
    @Post('email/verify')
    async verifyEmail(@Body() body: VerifyEmailDto): Promise<ApiSuccessResponse<null>> {
        const result = await this.authService.verifyEmail(body.token);

        if (!result.success) {
            switch (result.reason) {
                case 'TOKEN_NOT_FOUND':
                    throw new ApiException(
                        'AUTH_EMAIL_VERIFICATION_TOKEN_INVALID',
                        '유효하지 않은 인증 링크입니다.',
                        HttpStatus.BAD_REQUEST,
                    );

                case 'TOKEN_EXPIRED':
                    throw new ApiException('AUTH_EMAIL_VERIFICATION_TOKEN_EXPIRED', '인증 링크가 만료되었습니다.', HttpStatus.BAD_REQUEST);

                case 'TOKEN_UNAVAILABLE':
                    throw new ApiException(
                        'AUTH_EMAIL_VERIFICATION_TOKEN_UNAVAILABLE',
                        '사용할 수 없는 인증 링크입니다.',
                        HttpStatus.BAD_REQUEST,
                    );
            }
        }

        return {
            message: '이메일 인증이 완료되었습니다.',
            data: null,
        };
    }

    /**
     * 로그인 API
     */
    @Post('login')
    async login(
        @Body() body: LoginDto,
        @Res({ passthrough: true }) response: Response,
    ): Promise<ApiSuccessResponse<{ accessToken: string; expiresIn: number }>> {
        const result = await this.authService.findUserByEmail(body.email);

        if (!result) {
            throw new ApiException('AUTH_LOGIN_FAILED', '로그인에 실패했습니다.', HttpStatus.UNAUTHORIZED);
        }

        const isPasswordValid = await this.authService.verifyPassword(body.password, result.passwordHash);

        if (!isPasswordValid) {
            throw new ApiException('AUTH_LOGIN_FAILED', '로그인에 실패했습니다.', HttpStatus.UNAUTHORIZED);
        }

        if (result.emailVerifiedAt === null) {
            throw new ApiException(
                'AUTH_LOGIN_FAILED',
                '이메일 인증을 해야 로그인이 가능합니다. 메일을 확인해주세요',
                HttpStatus.UNAUTHORIZED,
            );
        }

        const accessToken = await this.tokenService.issueAccessToken(result.id);
        const refreshToken = await this.tokenService.issueRefreshToken(result.id);

        this.setRefreshTokenCookie(response, refreshToken);

        return {
            message: '로그인에 성공했습니다.',
            data: {
                accessToken,
                expiresIn: ACCESS_TOKEN_TTL_SECONDS,
            },
        };
    }

    /**
     * 쿠키의 리프레시 토큰을 소비하고 새로운 토큰 쌍을 반환한다.
     */
    @Post('refresh')
    @HttpCode(HttpStatus.OK)
    async refresh(
        @Headers('cookie') cookie: string | undefined,
        @Headers('origin') origin: string | undefined,
        @Res({ passthrough: true }) response: Response,
    ): Promise<ApiSuccessResponse<{ accessToken: string; expiresIn: number }>> {
        this.validateRequestOrigin(origin);
        const refreshToken = this.readRefreshTokenCookie(cookie);

        if (!refreshToken) {
            throw new UnauthorizedException('유효한 리프레시 토큰이 필요합니다.');
        }

        const tokens = await this.tokenService.rotateTokens(refreshToken);
        this.setRefreshTokenCookie(response, tokens.refreshToken);

        return {
            message: '토큰을 갱신했습니다.',
            data: {
                accessToken: tokens.accessToken,
                expiresIn: ACCESS_TOKEN_TTL_SECONDS,
            },
        };
    }

    /**
     * 현재 리프레시 토큰을 폐기하고 인증 쿠키를 삭제한다.
     */
    @Post('logout')
    @HttpCode(HttpStatus.OK)
    async logout(
        @Headers('cookie') cookie: string | undefined,
        @Headers('origin') origin: string | undefined,
        @Res({ passthrough: true }) response: Response,
    ): Promise<ApiSuccessResponse<null>> {
        this.validateRequestOrigin(origin);
        const refreshToken = this.readRefreshTokenCookie(cookie);

        if (refreshToken) {
            await this.tokenService.revokeRefreshToken(refreshToken);
        }

        response.clearCookie('refreshToken', this.refreshTokenCookieOptions());

        return {
            message: '로그아웃에 성공했습니다.',
            data: null,
        };
    }

    private validateRequestOrigin(origin: string | undefined): void {
        if (origin && origin !== this.config.corsOrigin && origin !== new URL(this.config.appUrl).origin) {
            throw new ApiException('AUTH_ORIGIN_FORBIDDEN', '허용되지 않은 요청 출처입니다.', HttpStatus.FORBIDDEN);
        }
    }

    private readRefreshTokenCookie(cookie: string | undefined): string | undefined {
        const values = (cookie ?? '')
            .split(';')
            .map((entry) => entry.trim())
            .filter((entry) => entry.startsWith('refreshToken='))
            .map((entry) => entry.slice('refreshToken='.length));

        if (values.length !== 1 || !/^[A-Za-z0-9_-]{43}$/.test(values[0])) {
            return undefined;
        }

        return values[0];
    }

    private setRefreshTokenCookie(response: Response, refreshToken: { token: string; expiresAt: Date }): void {
        response.cookie('refreshToken', refreshToken.token, {
            ...this.refreshTokenCookieOptions(),
            expires: refreshToken.expiresAt,
        });
    }

    private refreshTokenCookieOptions(): CookieOptions {
        return {
            httpOnly: true,
            secure: this.config.nodeEnv === 'production' || this.config.appUrl.startsWith('https://'),
            sameSite: 'lax',
            path: `/${this.config.globalPrefix.replace(/^\/+|\/+$/g, '')}/v1/auth`,
        };
    }
}
