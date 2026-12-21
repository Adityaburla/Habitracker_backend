import { ConflictException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { compare, hash } from 'bcryptjs';
import { Model } from 'mongoose';
import { CreateUserDto } from './dto/create-user.dto.js';
import { User, UserDocument } from './user.schema.js';

const DUMMY_BCRYPT_HASH =
  '$2b$12$dHDAssTEey/mUSaA.wgcsuasFrJOCyvsjF/M0Z17kzHYcgKZm.H26';

export interface UserResponse {
  id: string;
  name: string;
  email: string;
  createdAt: Date;
}

@Injectable()
export class UsersService {
  constructor(@InjectModel(User.name) private readonly userModel: Model<User>) {}

  async register(input: CreateUserDto): Promise<UserResponse> {
    const email = input.email.trim().toLowerCase();
    const existingUser = await this.userModel.findOne({ email }).exec();
    if (existingUser) {
      throw new ConflictException('An account with this email already exists');
    }

    const passwordHash = await hash(input.password, 12);

    try {
      const user = await this.userModel.create({
        name: input.name.trim(),
        email,
        passwordHash,
      });

      return {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        createdAt: user.createdAt,
      };
    } catch (error) {
      if (this.isDuplicateEmailError(error)) {
        throw new ConflictException('An account with this email already exists');
      }
      throw error;
    }
  }

  async verifyCredentials(emailInput: string, password: string): Promise<UserResponse | null> {
    const email = emailInput.trim().toLowerCase();
    const user = await this.userModel
      .findOne({ email })
      .select('+passwordHash')
      .exec();

    const isPasswordValid = await compare(
      password,
      user?.passwordHash ?? DUMMY_BCRYPT_HASH,
    );
    if (!user || !isPasswordValid) return null;

    return this.toUserResponse(user);
  }

  async findById(id: string): Promise<UserResponse | null> {
    const user = await this.userModel.findById(id).exec();
    return user ? this.toUserResponse(user) : null;
  }

  private isDuplicateEmailError(error: unknown): boolean {
    return (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === 11000
    );
  }

  private toUserResponse(user: UserDocument): UserResponse {
    return {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      createdAt: user.createdAt,
    };
  }
}