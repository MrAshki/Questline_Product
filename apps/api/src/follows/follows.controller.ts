import {
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UseGuards
} from "@nestjs/common";
import { FollowStatus } from "@prisma/client";
import { AuthGuard } from "../auth/auth.guard";
import { CurrentUser } from "../auth/current-user.decorator";
import { apiSuccess } from "../common/api-response";
import type { SafeUser } from "../users/users.service";
import { FollowsService } from "./follows.service";

@Controller()
@UseGuards(AuthGuard)
export class FollowsController {
  constructor(private readonly followsService: FollowsService) {}

  @Post("follows/:targetUserId/request")
  async requestFollow(
    @CurrentUser() user: SafeUser,
    @Param("targetUserId", new ParseUUIDPipe({ version: "4" }))
    targetUserId: string
  ) {
    return apiSuccess(await this.followsService.requestFollow(user, targetUserId));
  }

  @Post("follows/:id/accept")
  async acceptFollow(
    @CurrentUser() user: SafeUser,
    @Param("id", new ParseUUIDPipe({ version: "4" })) id: string
  ) {
    return apiSuccess(await this.followsService.acceptFollow(user, id));
  }

  @Post("follows/:id/reject")
  async rejectFollow(
    @CurrentUser() user: SafeUser,
    @Param("id", new ParseUUIDPipe({ version: "4" })) id: string
  ) {
    return apiSuccess(await this.followsService.rejectFollow(user, id));
  }

  @Delete("follows/:id")
  async deleteFollow(
    @CurrentUser() user: SafeUser,
    @Param("id", new ParseUUIDPipe({ version: "4" })) id: string
  ) {
    return apiSuccess(await this.followsService.deleteFollow(user, id));
  }

  @Get("me/following")
  async listFollowing(
    @CurrentUser() user: SafeUser,
    @Query("status") status?: FollowStatus
  ) {
    return apiSuccess(await this.followsService.listFollowing(user, status));
  }

  @Get("me/followers")
  async listFollowers(
    @CurrentUser() user: SafeUser,
    @Query("status") status?: FollowStatus
  ) {
    return apiSuccess(await this.followsService.listFollowers(user, status));
  }

  @Get("me/follows")
  async getFollowSummary(@CurrentUser() user: SafeUser) {
    return apiSuccess(await this.followsService.getFollowSummary(user));
  }
}
