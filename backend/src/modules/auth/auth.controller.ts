import type { CookieOptions, Request, Response } from 'express';
import type { AppConfig } from '../../config/env';
import { generateCsrfToken } from '../../middleware/csrf';
import { UnauthorizedError } from '../../shared/errors';
import { sendSuccess } from '../../shared/http';
import { logger } from '../../shared/logger';
import type { AuthService } from './auth.service';
import type { LoginInput, RegisterInput } from './auth.schema';

export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly config: AppConfig,
  ) {}

  private authCookieOptions(): CookieOptions {
    return {
      httpOnly: true,
      secure: this.config.COOKIE_SECURE,
      sameSite: this.config.COOKIE_SAME_SITE,
      path: '/',
      maxAge: 24 * 60 * 60 * 1000,
    };
  }

  private csrfCookieOptions(): CookieOptions {
    return {
      httpOnly: false,
      secure: this.config.COOKIE_SECURE,
      sameSite: this.config.COOKIE_SAME_SITE,
      path: '/',
      maxAge: 24 * 60 * 60 * 1000,
    };
  }

  private setSessionCookies(res: Response, accessToken: string): string {
    const csrfToken = generateCsrfToken();
    res.cookie(this.config.COOKIE_NAME, accessToken, this.authCookieOptions());
    res.cookie(this.config.CSRF_COOKIE_NAME, csrfToken, this.csrfCookieOptions());
    return csrfToken;
  }

  csrf = (_req: Request, res: Response): void => {
    const csrfToken = generateCsrfToken();
    res.cookie(this.config.CSRF_COOKIE_NAME, csrfToken, this.csrfCookieOptions());
    sendSuccess(res, 200, { csrfToken });
  };

  register = async (req: Request, res: Response): Promise<void> => {
    const input = req.body as RegisterInput;
    const result = await this.authService.register(input);
    const csrfToken = this.setSessionCookies(res, result.accessToken);
    sendSuccess(res, 201, { user: result.user, csrfToken });
  };

  login = async (req: Request, res: Response): Promise<void> => {
    const input = req.body as LoginInput;
    try {
      const result = await this.authService.login(input);
      const csrfToken = this.setSessionCookies(res, result.accessToken);
      sendSuccess(res, 200, { user: result.user, csrfToken });
    } catch (err) {
      logger.warn(
        { correlationId: req.correlationId, email: input.email },
        'Failed authentication attempt',
      );
      throw err;
    }
  };

  logout = (_req: Request, res: Response): void => {
    res.clearCookie(this.config.COOKIE_NAME, {
      httpOnly: true,
      secure: this.config.COOKIE_SECURE,
      sameSite: this.config.COOKIE_SAME_SITE,
      path: '/',
    });
    res.clearCookie(this.config.CSRF_COOKIE_NAME, {
      httpOnly: false,
      secure: this.config.COOKIE_SECURE,
      sameSite: this.config.COOKIE_SAME_SITE,
      path: '/',
    });
    sendSuccess(res, 200, { loggedOut: true });
  };

  me = async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      throw new UnauthorizedError();
    }
    const user = await this.authService.getProfile(req.user.id);
    sendSuccess(res, 200, { user });
  };
}
