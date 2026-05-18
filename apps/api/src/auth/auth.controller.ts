import { Body, Controller, Post } from "@nestjs/common";
import { apiSuccess } from "../common/api-response";
import { AuthService } from "./auth.service";
import { LoginDto } from "./dto/login.dto";
import { RegisterDto } from "./dto/register.dto";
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

  @Post("select-role")
  async selectRole(@Body() dto: SelectRoleDto) {
    return apiSuccess(await this.authService.selectRole(dto));
  }
}
