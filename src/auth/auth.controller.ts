import { Body, Controller, HttpCode, HttpStatus, Post, UnauthorizedException } from '@nestjs/common';
import { Public, TokenService } from '@nestjs/authentication';
import { LoginDto } from './dto/login.dto.js';
import { UsersService } from '../users/users.service.js';

@Public()
@Controller('auth')
export class AuthController {
  constructor(
    private readonly usersService: UsersService,
    private readonly tokens: TokenService,
  ) {}

  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(@Body() input: LoginDto) {
    const user = await this.usersService.verifyCredentials(
      input.email,
      input.password,
    );
    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }

    return {
      ...(await this.tokens.issue(user.id)),
      user,
    };
  }
}