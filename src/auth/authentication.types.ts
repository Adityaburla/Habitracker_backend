import type { UserResponse } from '../users/users.service.js';

declare module '@nestjs/authentication' {
  interface AuthenticationTypes {
    user: UserResponse;
    refreshTokens: false;
  }
}