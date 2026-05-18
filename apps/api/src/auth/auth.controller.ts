import { Body, Controller, Get, Post, UseGuards } from "@nestjs/common";
import { apiSuccess } from "../common/api-response";
import type { SafeUser } from "../users/users.service";
import { AuthGuard } from "./auth.guard";
import { AuthService } from "./auth.service";
import { CurrentUser } from "./current-user.decorator";
import { LoginDto } from "./dto/login.dto";
import { LogoutDto } from "./dto/logout.dto";
import { RegisterDto } from "./dto/register.dto";
import { RefreshTokenDto } from "./dto/refresh-token.dto";
import { SelectRoleDto } from "./dto/select-role.dto";

@Controller("auth")
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post("register")
  async register(@Body() dto: RegisterDto) {
    return apiSuccess(await this.authService.register(dto));
  }

  @Post("login")
  async login(@Body() dto: LoginDto) {
    return apiSuccess(await this.authService.login(dto));
  }

  @Get("me")
  @UseGuards(AuthGuard)
  getMe(@CurrentUser() user: SafeUser) {
    return apiSuccess({ user });
  }

  @Post("refresh")
  async refresh(@Body() dto: RefreshTokenDto) {
    return apiSuccess(await this.authService.refresh(dto));
  }

  @Post("logout")
  async logout(@Body() dto: LogoutDto) {
    return apiSuccess(await this.authService.logout(dto));
  }

  @Post("select-role")
  @UseGuards(AuthGuard)
  async selectRole(@CurrentUser() user: SafeUser, @Body() dto: SelectRoleDto) {
    return apiSuccess(await this.authService.selectRole(user.id, dto));
  }
}
