import { Injectable } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { AuthRepository, VerifyEmailTokenResult } from '../repositories/auth.repository.ts';
import { TokenService } from './token.service.ts';
import { UsersService } from './users.service.ts';

@Injectable()
export class AuthService {
    private readonly saltRounds = 12;
    constructor(
        private readonly usersService: UsersService,
        private readonly authRepository: AuthRepository,
        private readonly tokenService: TokenService,
    ) {}

    async existsUserEmail(email: string): Promise<boolean> {
        const user = await this.usersService.findByEmail(email);
        return !!user;
    }

    async hashPassword(password: string): Promise<string> {
        return await bcrypt.hash(password, this.saltRounds);
    }

    async verifyPassword(password: string, hashedPassword: string): Promise<boolean> {
        return await bcrypt.compare(password, hashedPassword);
    }

    /**
     * 원본 인증 토큰을 SHA-256으로 해시한 뒤 저장소에 인증 처리를 요청한다.
     */
    async verifyEmail(token: string): Promise<VerifyEmailTokenResult> {
        const tokenHash = this.tokenService.hashOpaqueToken(token);

        return await this.authRepository.verifyEmailToken(tokenHash);
    }

    async findUserByEmail(email: string) {
        return await this.usersService.findByEmail(email);
    }
}
