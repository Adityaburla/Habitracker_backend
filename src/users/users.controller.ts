import { Body, Controller, Post } from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import { CreateUserDto } from './dto/create-user.dto.js';
import { UserResponse, UsersService } from './users.service.js';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Post('register')
  @Public()
  register(@Body() input: CreateUserDto): Promise<UserResponse> {
    return this.usersService.register(input);
  }
}