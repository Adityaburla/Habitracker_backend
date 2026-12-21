import { ConflictException } from '@nestjs/common';
import { hash } from 'bcryptjs';
import { Model } from 'mongoose';
import { CreateUserDto } from './dto/create-user.dto.js';
import { User } from './user.schema.js';
import { UsersService } from './users.service.js';

describe('UsersService', () => {
  const input: CreateUserDto = {
    name: ' Ada Lovelace ',
    email: ' ADA@EXAMPLE.COM ',
    password: 'a-secure-password',
  };

  let userModel: {
    findOne: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
  };
  let service: UsersService;

  beforeEach(() => {
    userModel = {
      findOne: vi.fn().mockReturnValue({
        select: vi.fn().mockReturnThis(),
        exec: vi.fn().mockResolvedValue(null),
      }),
      create: vi.fn().mockResolvedValue({
        _id: { toString: () => 'user-id' },
        name: 'Ada Lovelace',
        email: 'ada@example.com',
        createdAt: new Date('2026-01-01T00:00:00.000Z'),
        passwordHash: 'never-return-this',
      }),
    };
    service = new UsersService(userModel as unknown as Model<User>);
  });

  it('hashes the password and returns a safe user response', async () => {
    const response = await service.register(input);
    const savedUser = userModel.create.mock.calls[0][0];

    expect(userModel.findOne).toHaveBeenCalledWith({ email: 'ada@example.com' });
    expect(savedUser.name).toBe('Ada Lovelace');
    expect(savedUser.email).toBe('ada@example.com');
    expect(savedUser.passwordHash).not.toBe(input.password);
    expect(response).toEqual({
      id: 'user-id',
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
    });
    expect(response).not.toHaveProperty('passwordHash');
  });

  it('rejects an email that is already registered', async () => {
    userModel.findOne.mockReturnValue({
      select: vi.fn().mockReturnThis(),
      exec: vi.fn().mockResolvedValue({ _id: 'existing-user' }),
    });

    await expect(service.register(input)).rejects.toBeInstanceOf(ConflictException);
    expect(userModel.create).not.toHaveBeenCalled();
  });

  it('maps a concurrent duplicate-email insert to a conflict', async () => {
    userModel.create.mockRejectedValue({ code: 11000 });

    await expect(service.register(input)).rejects.toBeInstanceOf(ConflictException);
  });

  it('verifies a password and returns only safe user details', async () => {
    const user = {
      _id: { toString: () => 'user-id' },
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
      passwordHash: await hash('a-secure-password', 4),
    };
    const query = {
      select: vi.fn().mockReturnThis(),
      exec: vi.fn().mockResolvedValue(user),
    };
    userModel.findOne.mockReturnValue(query);

    await expect(
      service.verifyCredentials('ADA@EXAMPLE.COM', 'a-secure-password'),
    ).resolves.toEqual({
      id: 'user-id',
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
    });
    expect(query.select).toHaveBeenCalledWith('+passwordHash');
  });

  it('returns the same null result for an unknown account', async () => {
    await expect(
      service.verifyCredentials('missing@example.com', 'a-secure-password'),
    ).resolves.toBeNull();
  });
});