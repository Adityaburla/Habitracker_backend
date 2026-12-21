import {
  AuthenticationRegistry,
  JwtBearerProvider,
  type JwtClaims,
} from '@nestjs/authentication';
import { Injectable } from '@nestjs/common';
import { UserResponse, UsersService } from '../users/users.service.js';

@Injectable()
export class JwtAuthProvider extends JwtBearerProvider<UserResponse> {
  constructor(
    private readonly usersService: UsersService,
    registry: AuthenticationRegistry,
  ) {
    super();
    registry.registerProvider(this, { order: 1 });
  }

  protected validate(claims: JwtClaims): Promise<UserResponse | null> {
    return claims.sub ? this.usersService.findById(claims.sub) : Promise.resolve(null);
  }
}