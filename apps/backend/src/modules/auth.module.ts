import { Module } from '@nestjs/common';
import { AuthService } from '../services/auth.service.ts';
import { AuthController } from '../controllers/auth.controller.ts';
import { UsersModule } from './users.module.ts';
import { AuthRepository } from '../repositories/auth.repository.ts';
import { MailService } from '../services/mail.service.ts';
import { TokenModule } from './token.module.ts';

@Module({
    imports: [UsersModule, TokenModule],
    controllers: [AuthController],
    providers: [AuthService, AuthRepository, MailService],
    exports: [AuthService],
})
export class AuthModule {}
