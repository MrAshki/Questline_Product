import {
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException
} from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { UsersService } from "../users/users.service";
import { LoginDto } from "./dto/login.dto";
import { RegisterDto } from "./dto/register.dto";
import { SelectRoleDto } from "./dto/select-role.dto";
import { hashPassword, verifyPassword } from "./password.util";

@Injectable()
export class AuthService {
  constructor(private readonly usersService: UsersService) {}

  async register(dto: RegisterDto) {
    try {
      const user = await this.usersService.create({
        mobile: dto.mobile,
        email: dto.email,
        displayName: dto.displayName,
        passwordHash: await hashPassword(dto.password)
      });

      return {
        user: this.usersService.toSafeUser(user)
      };
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        throw new ConflictException("Mobile or email already exists");
      }

      throw error;
    }
  }

  async login(dto: LoginDto) {
    const user = await this.usersService.findByMobile(dto.mobile);

    if (!user?.passwordHash) {
      throw new UnauthorizedException("Invalid mobile or password");
    }

    const isPasswordValid = await verifyPassword(dto.password, user.passwordHash);

    if (!isPasswordValid) {
      throw new UnauthorizedException("Invalid mobile or password");
    }

    return {
      user: this.usersService.toSafeUser(user)
    };
  }

  async selectRole(dto: SelectRoleDto) {
    const user = await this.usersService.findById(dto.userId);

    if (!user) {
      throw new NotFoundException("User not found");
    }

    if (user.role) {
      throw new ConflictException("User role already selected");
    }

    const updatedUser = await this.usersService.selectRole(user.id, dto.role);

    return {
      user: this.usersService.toSafeUser(updatedUser)
    };
  }
}
