import type { Role } from '@prisma/client';
import { ConflictError, NotFoundError, UnauthorizedError } from '../../shared/errors';
import { hashPassword, verifyPassword } from './auth.crypto';
import { signAccessToken } from './auth.jwt';
import type { AuthRepository, UserRecord } from './auth.repository';
import type { LoginInput, RegisterInput } from './auth.schema';

export interface PublicUserDto {
  id: string;
  name: string;
  email: string;
  role: Role;
  createdAt: Date;
}

export interface AuthResult {
  user: PublicUserDto;
  accessToken: string;
}

export interface JwtConfig {
  secret: string;
  expiresIn: string;
}

function toPublicUser(user: UserRecord): PublicUserDto {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
  };
}

export class AuthService {
  constructor(
    private readonly repo: AuthRepository,
    private readonly jwtConfig: JwtConfig,
  ) {}

  async register(input: RegisterInput): Promise<AuthResult> {
    const existing = await this.repo.findByEmail(input.email);
    if (existing) {
      throw new ConflictError('EMAIL_EXISTS', 'An account with this email already exists.');
    }

    const passwordHash = await hashPassword(input.password);
    const created = await this.repo.createUser({
      name: input.name,
      email: input.email,
      passwordHash,
      role: 'USER',
    });

    const accessToken = signAccessToken(
      { sub: created.id, email: created.email, role: created.role },
      this.jwtConfig.secret,
      this.jwtConfig.expiresIn,
    );

    return {
      user: toPublicUser(created),
      accessToken,
    };
  }

  async login(input: LoginInput): Promise<AuthResult> {
    const user = await this.repo.findByEmail(input.email);
    if (!user) {
      throw new UnauthorizedError('Invalid email or password.', 'INVALID_CREDENTIALS');
    }

    const valid = await verifyPassword(user.passwordHash, input.password);
    if (!valid) {
      throw new UnauthorizedError('Invalid email or password.', 'INVALID_CREDENTIALS');
    }

    const accessToken = signAccessToken(
      { sub: user.id, email: user.email, role: user.role },
      this.jwtConfig.secret,
      this.jwtConfig.expiresIn,
    );

    return {
      user: toPublicUser(user),
      accessToken,
    };
  }

  async getProfile(userId: string): Promise<PublicUserDto> {
    const user = await this.repo.findById(userId);
    if (!user) {
      throw new NotFoundError('USER_NOT_FOUND', 'User account not found.');
    }
    return toPublicUser(user);
  }
}
