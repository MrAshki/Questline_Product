import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException
} from "@nestjs/common";
import {
  CoachAthleteConnectionStatus,
  CoachQuestStatus,
  CoachQuestVisibility,
  CoachSportDisciplineApprovalStatus,
  CoachVerificationStatus,
  Prisma,
  QuestParticipantPaymentStatus,
  QuestParticipantSource,
  QuestParticipantStatus,
  UserRole
} from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { type SafeUser, UsersService } from "../users/users.service";
import type { CreateCoachQuestDto } from "./dto/create-coach-quest.dto";
import type { CreateQuestParticipantDto } from "./dto/create-quest-participant.dto";
import type { ListCoachQuestsDto } from "./dto/list-coach-quests.dto";
import type { UpdateCoachQuestDto } from "./dto/update-coach-quest.dto";

const activeParticipantPaymentStatuses = [
  QuestParticipantPaymentStatus.PAID,
  QuestParticipantPaymentStatus.WAIVED
] satisfies QuestParticipantPaymentStatus[];
const activeParticipantPaymentStatusSet = new Set<QuestParticipantPaymentStatus>(
  activeParticipantPaymentStatuses
);
const sessionPlanIncompleteMessage =
  "برای انتشار کوئست، باید همه جلسه‌های برنامه‌ریزی‌شده را بسازی.";

const duplicateBlockingParticipantStatuses = [
  QuestParticipantStatus.INVITED,
  QuestParticipantStatus.PENDING_PAYMENT,
  QuestParticipantStatus.ACTIVE,
  QuestParticipantStatus.PAUSED,
  QuestParticipantStatus.COMPLETED
] satisfies QuestParticipantStatus[];

const questInclude = {
  sportDiscipline: {
    select: {
      id: true,
      code: true,
      nameFa: true,
      nameEn: true
    }
  },
  participants: {
    where: {
      deletedAt: null
    },
    select: {
      id: true,
      status: true,
      paymentStatus: true
    }
  },
  questSessions: {
    where: {
      deletedAt: null
    },
    select: {
      id: true
    }
  }
} satisfies Prisma.CoachQuestInclude;

const participantInclude = {
  athleteUser: {
    select: {
      id: true,
      mobile: true,
      role: true,
      status: true,
      displayName: true,
      createdAt: true,
      updatedAt: true
    }
  },
  athleteProfile: {
    select: {
      id: true,
      userId: true,
      publicName: true,
      phone: true,
      city: true,
      createdAt: true,
      updatedAt: true
    }
  },
  coachAthleteConnection: {
    select: {
      id: true,
      localDisplayName: true,
      phone: true,
      status: true,
      accessStatus: true,
      renewalStatus: true,
      sportDisciplineId: true
    }
  }
} satisfies Prisma.QuestParticipantInclude;

type QuestWithRelations = Prisma.CoachQuestGetPayload<{
  include: typeof questInclude;
}>;

type ParticipantWithRelations = Prisma.QuestParticipantGetPayload<{
  include: typeof participantInclude;
}>;

type InviteState =
  | "EXISTING_USER"
  | "EXISTING_RELATIONSHIP"
  | "PHONE_ONLY_INVITE";

@Injectable()
export class CoachQuestsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly usersService: UsersService
  ) {}

  async create(user: SafeUser, dto: CreateCoachQuestDto) {
    const coachProfile = await this.readApprovedCoachProfile(user);
    const title = this.normalizeRequiredText(dto.title, "Quest title is required");
    const visibility = dto.visibility ?? CoachQuestVisibility.PRIVATE;
    const athletePhone =
      visibility === CoachQuestVisibility.PRIVATE
        ? this.normalizeRequiredText(
            dto.athletePhone ?? "",
            "Athlete phone is required for private quests"
          )
        : undefined;
    const startsAt = this.parseOptionalDate(dto.startsAt);
    const endsAt = this.parseOptionalDate(dto.endsAt);

    this.assertValidDateRange(startsAt, endsAt);
    await this.assertApprovedDiscipline(coachProfile.id, dto.sportDisciplineId);

    const quest = await this.prisma.coachQuest.create({
      data: {
        coachProfileId: coachProfile.id,
        sportDisciplineId: dto.sportDisciplineId,
        visibility,
        status: CoachQuestStatus.DRAFT,
        title,
        summary: this.normalizeOptionalText(dto.summary),
        description: this.normalizeOptionalText(dto.description),
        locationText: this.normalizeOptionalText(dto.locationText),
        startsAt,
        endsAt,
        capacity:
          visibility === CoachQuestVisibility.PRIVATE ? 1 : dto.capacity,
        plannedSessionCount: dto.plannedSessionCount,
        priceAmount: this.parsePriceAmount(dto.priceAmount),
        currencyCode: dto.currencyCode ?? "IRR"
      } satisfies Prisma.CoachQuestUncheckedCreateInput,
      include: questInclude
    });

    if (athletePhone) {
      await this.createPrivateQuestParticipant({
        coachProfileId: coachProfile.id,
        phone: athletePhone,
        questId: quest.id,
        sportDisciplineId: quest.sportDisciplineId
      });

      return this.toQuestResponse(
        await this.readOwnedQuestOrThrow(coachProfile.id, quest.id)
      );
    }

    return this.toQuestResponse(quest);
  }

  async list(user: SafeUser, query: ListCoachQuestsDto) {
    const coachProfile = await this.readApprovedCoachProfile(user);
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const startsAt = this.buildStartsAtFilter(query);
    const where: Prisma.CoachQuestWhereInput = {
      coachProfileId: coachProfile.id,
      deletedAt: null,
      ...(query.status ? { status: query.status } : {}),
      ...(query.visibility ? { visibility: query.visibility } : {}),
      ...(query.sportDisciplineId
        ? { sportDisciplineId: query.sportDisciplineId }
        : {}),
      ...(startsAt ? { startsAt } : {})
    };
    const [items, total] = await Promise.all([
      this.prisma.coachQuest.findMany({
        where,
        include: questInclude,
        orderBy: [{ createdAt: "desc" }],
        skip: (page - 1) * limit,
        take: limit
      }),
      this.prisma.coachQuest.count({ where })
    ]);

    return {
      items: items.map((quest) => this.toQuestResponse(quest)),
      page,
      limit,
      total
    };
  }

  async getById(user: SafeUser, questId: string) {
    const coachProfile = await this.readApprovedCoachProfile(user);

    return this.toQuestResponse(
      await this.readOwnedQuestOrThrow(coachProfile.id, questId)
    );
  }

  async updateDraft(
    user: SafeUser,
    questId: string,
    dto: UpdateCoachQuestDto
  ) {
    const coachProfile = await this.readApprovedCoachProfile(user);
    const quest = await this.readOwnedQuestOrThrow(coachProfile.id, questId);

    this.assertDraftQuest(quest);

    if (hasOwn(dto, "sportDisciplineId") && !dto.sportDisciplineId) {
      throw new BadRequestException("Sport discipline is required");
    }

    if (dto.sportDisciplineId !== undefined && dto.sportDisciplineId !== quest.sportDisciplineId) {
      await this.assertApprovedDiscipline(coachProfile.id, dto.sportDisciplineId);
    }

    const startsAt = hasOwn(dto, "startsAt")
      ? this.parseOptionalDate(dto.startsAt)
      : quest.startsAt;
    const endsAt = hasOwn(dto, "endsAt")
      ? this.parseOptionalDate(dto.endsAt)
      : quest.endsAt;
    const nextVisibility = dto.visibility ?? quest.visibility;
    const data: Prisma.CoachQuestUncheckedUpdateInput = {};

    this.assertValidDateRange(startsAt, endsAt);

    if (hasOwn(dto, "title") && !dto.title) {
      throw new BadRequestException("Quest title is required");
    }

    if (dto.title !== undefined) {
      data.title = this.normalizeRequiredText(dto.title, "Quest title is required");
    }

    if (dto.sportDisciplineId !== undefined) {
      data.sportDisciplineId = dto.sportDisciplineId;
    }

    if (hasOwn(dto, "visibility") && !dto.visibility) {
      throw new BadRequestException("Quest visibility is required");
    }

    if (dto.visibility !== undefined) {
      data.visibility = dto.visibility;
    }

    if (hasOwn(dto, "summary")) {
      data.summary = this.normalizeOptionalText(dto.summary);
    }

    if (hasOwn(dto, "description")) {
      data.description = this.normalizeOptionalText(dto.description);
    }

    if (hasOwn(dto, "locationText")) {
      data.locationText = this.normalizeOptionalText(dto.locationText);
    }

    if (hasOwn(dto, "startsAt")) {
      data.startsAt = startsAt;
    }

    if (hasOwn(dto, "endsAt")) {
      data.endsAt = endsAt;
    }

    if (dto.capacity !== undefined) {
      data.capacity = dto.capacity;
    } else if (
      dto.visibility === CoachQuestVisibility.PRIVATE &&
      quest.capacity === null
    ) {
      data.capacity = 1;
    }

    if (dto.plannedSessionCount !== undefined) {
      data.plannedSessionCount = dto.plannedSessionCount;
    }

    if (hasOwn(dto, "priceAmount")) {
      data.priceAmount = this.parsePriceAmount(dto.priceAmount);
    }

    if (hasOwn(dto, "currencyCode") && !dto.currencyCode) {
      throw new BadRequestException("Currency code is required");
    }

    if (dto.currencyCode !== undefined) {
      data.currencyCode = dto.currencyCode;
    }

    if (
      nextVisibility === CoachQuestVisibility.PRIVATE &&
      data.capacity === undefined &&
      quest.capacity === null
    ) {
      data.capacity = 1;
    }

    const updatedQuest = await this.prisma.coachQuest.update({
      where: {
        id: quest.id
      },
      data,
      include: questInclude
    });

    return this.toQuestResponse(updatedQuest);
  }

  async publish(user: SafeUser, questId: string) {
    const coachProfile = await this.readApprovedCoachProfile(user);
    const quest = await this.readOwnedQuestOrThrow(coachProfile.id, questId);

    this.assertDraftQuest(quest);
    await this.assertApprovedDiscipline(coachProfile.id, quest.sportDisciplineId);
    this.assertPublishable(quest);
    this.assertSessionPlanComplete(quest);

    const updatedQuest = await this.prisma.coachQuest.update({
      where: {
        id: quest.id
      },
      data: {
        status: CoachQuestStatus.PUBLISHED,
        publishedAt: quest.publishedAt ?? new Date()
      },
      include: questInclude
    });

    return this.toQuestResponse(updatedQuest);
  }

  async close(user: SafeUser, questId: string) {
    const coachProfile = await this.readApprovedCoachProfile(user);
    const quest = await this.readOwnedQuestOrThrow(coachProfile.id, questId);

    if (
      quest.status !== CoachQuestStatus.PUBLISHED &&
      quest.status !== CoachQuestStatus.ACTIVE
    ) {
      throw new ForbiddenException("Quest can only be closed from published or active status");
    }

    const updatedQuest = await this.prisma.coachQuest.update({
      where: {
        id: quest.id
      },
      data: {
        status: CoachQuestStatus.CLOSED
      },
      include: questInclude
    });

    return this.toQuestResponse(updatedQuest);
  }

  async cancel(user: SafeUser, questId: string) {
    const coachProfile = await this.readApprovedCoachProfile(user);
    const quest = await this.readOwnedQuestOrThrow(coachProfile.id, questId);

    if (
      quest.status !== CoachQuestStatus.DRAFT &&
      quest.status !== CoachQuestStatus.PUBLISHED &&
      quest.status !== CoachQuestStatus.ACTIVE
    ) {
      throw new ForbiddenException("Quest cannot be cancelled in this status");
    }

    const updatedQuest = await this.prisma.coachQuest.update({
      where: {
        id: quest.id
      },
      data: {
        status: CoachQuestStatus.CANCELLED
      },
      include: questInclude
    });

    return this.toQuestResponse(updatedQuest);
  }

  async listParticipants(user: SafeUser, questId: string) {
    const coachProfile = await this.readApprovedCoachProfile(user);
    const quest = await this.readOwnedQuestOrThrow(coachProfile.id, questId);
    const participants = await this.prisma.questParticipant.findMany({
      where: {
        coachQuestId: quest.id,
        deletedAt: null
      },
      include: participantInclude,
      orderBy: {
        createdAt: "desc"
      }
    });

    return {
      items: participants.map((participant) =>
        this.toParticipantResponse(participant)
      ),
      total: participants.length
    };
  }

  async addParticipant(
    user: SafeUser,
    questId: string,
    dto: CreateQuestParticipantDto
  ) {
    const coachProfile = await this.readApprovedCoachProfile(user);
    const quest = await this.readOwnedQuestOrThrow(coachProfile.id, questId);
    const phone = this.normalizeRequiredText(dto.phone, "Participant phone is required");

    this.assertParticipantMutationAllowed(quest);
    await this.assertNoBlockingDuplicateParticipant(quest.id, phone);

    const [athleteUser, activeConnection] = await Promise.all([
      this.prisma.user.findFirst({
        where: {
          mobile: phone,
          deletedAt: null
        },
        include: {
          athleteProfile: true
        }
      }),
      this.prisma.coachAthleteConnection.findFirst({
        where: {
          coachProfileId: coachProfile.id,
          phone,
          sportDisciplineId: quest.sportDisciplineId,
          status: CoachAthleteConnectionStatus.ACTIVE,
          deletedAt: null
        },
        include: {
          athleteUser: true,
          athleteProfile: true
        }
      })
    ]);
    const now = new Date();
    const linkedAthleteUser =
      activeConnection?.athleteUser ?? athleteUser ?? null;
    const ensuredAthleteProfile =
      linkedAthleteUser?.role === UserRole.ATHLETE
        ? await this.usersService.ensureAthleteProfileForUser(
            linkedAthleteUser.id
          )
        : null;
    const athleteUserId = activeConnection?.athleteUserId ?? athleteUser?.id;
    const athleteProfileId =
      activeConnection?.athleteProfileId ??
      ensuredAthleteProfile?.id ??
      readActiveAthleteProfileId(athleteUser);

    if (
      activeConnection &&
      ((!activeConnection.athleteUserId && athleteUserId) ||
        (!activeConnection.athleteProfileId && athleteProfileId))
    ) {
      await this.prisma.coachAthleteConnection.update({
        where: { id: activeConnection.id },
        data: {
          athleteUserId: activeConnection.athleteUserId ?? athleteUserId,
          athleteProfileId:
            activeConnection.athleteProfileId ?? athleteProfileId
        }
      });
    }

    const participant = await this.prisma.questParticipant.create({
      data: {
        coachQuestId: quest.id,
        coachAthleteConnectionId: activeConnection?.id,
        athleteUserId,
        athleteProfileId,
        phone,
        localDisplayName: this.readParticipantDisplayName({
          dtoName: dto.localDisplayName,
          activeConnection,
          athleteUser
        }),
        source: dto.source ?? QuestParticipantSource.PRIVATE_INVITE,
        status: QuestParticipantStatus.INVITED,
        paymentStatus: QuestParticipantPaymentStatus.PENDING,
        invitedAt: now
      } satisfies Prisma.QuestParticipantUncheckedCreateInput,
      include: participantInclude
    });

    return {
      participant: this.toParticipantResponse(participant),
      inviteState: this.readInviteState(Boolean(athleteUser), Boolean(activeConnection))
    };
  }

  async activateParticipant(
    user: SafeUser,
    questId: string,
    participantId: string
  ) {
    const coachProfile = await this.readApprovedCoachProfile(user);
    const quest = await this.readOwnedQuestOrThrow(coachProfile.id, questId);
    const participant = await this.readOwnedParticipantOrThrow(
      quest.id,
      participantId
    );

    this.assertParticipantMutationAllowed(quest);
    this.assertParticipantCanBeActivated(quest, participant);
    await this.assertCapacityAvailable(quest, participant.id);

    const now = new Date();
    const isPaymentRequired = this.isPaymentRequired(quest);
    const updatedParticipant = await this.prisma.questParticipant.update({
      where: {
        id: participant.id
      },
      data: {
        status: QuestParticipantStatus.ACTIVE,
        paymentStatus: isPaymentRequired
          ? QuestParticipantPaymentStatus.PAID
          : QuestParticipantPaymentStatus.WAIVED,
        acceptedAt: participant.acceptedAt ?? now,
        termsAcceptedAt: participant.termsAcceptedAt ?? now,
        activatedAt: participant.activatedAt ?? now,
        cancelledAt: null
      },
      include: participantInclude
    });

    return this.toParticipantResponse(updatedParticipant);
  }

  async cancelParticipant(
    user: SafeUser,
    questId: string,
    participantId: string
  ) {
    const coachProfile = await this.readApprovedCoachProfile(user);
    const quest = await this.readOwnedQuestOrThrow(coachProfile.id, questId);
    const participant = await this.readOwnedParticipantOrThrow(
      quest.id,
      participantId
    );

    this.assertParticipantMutationAllowed(quest);

    const updatedParticipant = await this.prisma.questParticipant.update({
      where: {
        id: participant.id
      },
      data: {
        status: QuestParticipantStatus.CANCELLED,
        paymentStatus: QuestParticipantPaymentStatus.CANCELLED,
        cancelledAt: participant.cancelledAt ?? new Date()
      },
      include: participantInclude
    });

    return this.toParticipantResponse(updatedParticipant);
  }

  private async readApprovedCoachProfile(user: SafeUser) {
    if (user.role !== UserRole.COACH) {
      throw new ForbiddenException("Coach role is required");
    }

    const coachProfile = await this.prisma.coachProfile.findFirst({
      where: {
        userId: user.id,
        deletedAt: null
      },
      include: {
        verification: true
      }
    });

    if (!coachProfile) {
      throw new ForbiddenException("Coach profile is required");
    }

    if (
      coachProfile.verification?.status !== CoachVerificationStatus.APPROVED ||
      coachProfile.verification.deletedAt
    ) {
      throw new ForbiddenException("Approved coach verification is required");
    }

    return coachProfile;
  }

  private async assertApprovedDiscipline(
    coachProfileId: string,
    sportDisciplineId: string
  ) {
    const [sportDiscipline, approval] = await Promise.all([
      this.prisma.sportDiscipline.findFirst({
        where: {
          id: sportDisciplineId,
          isActive: true,
          deletedAt: null
        },
        select: {
          id: true
        }
      }),
      this.prisma.coachSportDisciplineApproval.findFirst({
        where: {
          coachProfileId,
          sportDisciplineId,
          status: CoachSportDisciplineApprovalStatus.APPROVED,
          deletedAt: null
        },
        select: {
          id: true
        }
      })
    ]);

    if (!sportDiscipline) {
      throw new NotFoundException("Sport discipline not found");
    }

    if (!approval) {
      throw new ForbiddenException("Coach is not approved for this discipline");
    }
  }

  private assertSessionPlanComplete(quest: QuestWithRelations) {
    if (quest.questSessions.length < quest.plannedSessionCount) {
      throw new BadRequestException(sessionPlanIncompleteMessage);
    }
  }

  private async readOwnedQuestOrThrow(coachProfileId: string, questId: string) {
    const quest = await this.prisma.coachQuest.findFirst({
      where: {
        id: questId,
        coachProfileId,
        deletedAt: null
      },
      include: questInclude
    });

    if (!quest) {
      throw new NotFoundException("Quest not found");
    }

    return quest;
  }

  private async readOwnedParticipantOrThrow(
    coachQuestId: string,
    participantId: string
  ) {
    const participant = await this.prisma.questParticipant.findFirst({
      where: {
        id: participantId,
        coachQuestId,
        deletedAt: null
      },
      include: participantInclude
    });

    if (!participant) {
      throw new NotFoundException("Quest participant not found");
    }

    return participant;
  }

  private async assertNoBlockingDuplicateParticipant(
    coachQuestId: string,
    phone: string
  ) {
    const duplicate = await this.prisma.questParticipant.findFirst({
      where: {
        coachQuestId,
        phone,
        status: {
          in: duplicateBlockingParticipantStatuses
        },
        deletedAt: null
      },
      select: {
        id: true
      }
    });

    if (duplicate) {
      throw new ConflictException(
        "Active or pending quest participant already exists"
      );
    }
  }

  private async assertCapacityAvailable(
    quest: QuestWithRelations,
    participantId: string
  ) {
    if (quest.capacity === null) {
      return;
    }

    const activeParticipantCount = await this.prisma.questParticipant.count({
      where: {
        coachQuestId: quest.id,
        id: {
          not: participantId
        },
        status: QuestParticipantStatus.ACTIVE,
        paymentStatus: {
          in: activeParticipantPaymentStatuses
        },
        deletedAt: null
      }
    });

    if (activeParticipantCount >= quest.capacity) {
      throw new ConflictException("Quest capacity is full");
    }
  }

  private async createPrivateQuestParticipant({
    coachProfileId,
    phone,
    questId,
    sportDisciplineId
  }: {
    coachProfileId: string;
    phone: string;
    questId: string;
    sportDisciplineId: string;
  }) {
    await this.assertNoBlockingDuplicateParticipant(questId, phone);

    const [athleteUser, activeConnection] = await Promise.all([
      this.prisma.user.findFirst({
        where: {
          mobile: phone,
          role: UserRole.ATHLETE,
          deletedAt: null
        },
        include: {
          athleteProfile: true
        }
      }),
      this.prisma.coachAthleteConnection.findFirst({
        where: {
          coachProfileId,
          phone,
          sportDisciplineId,
          status: CoachAthleteConnectionStatus.ACTIVE,
          deletedAt: null
        },
        include: {
          athleteUser: true,
          athleteProfile: true
        }
      })
    ]);
    const linkedAthleteUser =
      activeConnection?.athleteUser ?? athleteUser ?? null;
    const ensuredAthleteProfile =
      linkedAthleteUser?.role === UserRole.ATHLETE
        ? await this.usersService.ensureAthleteProfileForUser(
            linkedAthleteUser.id
          )
        : null;
    const athleteUserId =
      activeConnection?.athleteUserId ??
      (athleteUser?.role === UserRole.ATHLETE ? athleteUser.id : undefined);
    const athleteProfileId =
      activeConnection?.athleteProfileId ??
      ensuredAthleteProfile?.id ??
      readActiveAthleteProfileId(athleteUser);

    if (
      activeConnection &&
      ((!activeConnection.athleteUserId && athleteUserId) ||
        (!activeConnection.athleteProfileId && athleteProfileId))
    ) {
      await this.prisma.coachAthleteConnection.update({
        where: { id: activeConnection.id },
        data: {
          athleteUserId: activeConnection.athleteUserId ?? athleteUserId,
          athleteProfileId:
            activeConnection.athleteProfileId ?? athleteProfileId
        }
      });
    }

    await this.prisma.questParticipant.create({
      data: {
        coachQuestId: questId,
        coachAthleteConnectionId: activeConnection?.id,
        athleteUserId,
        athleteProfileId,
        phone,
        localDisplayName: this.readParticipantDisplayName({
          activeConnection,
          athleteUser,
          dtoName: undefined
        }),
        source: QuestParticipantSource.PRIVATE_INVITE,
        status: QuestParticipantStatus.INVITED,
        paymentStatus: QuestParticipantPaymentStatus.PENDING,
        invitedAt: new Date()
      } satisfies Prisma.QuestParticipantUncheckedCreateInput
    });
  }

  private assertDraftQuest(quest: QuestWithRelations) {
    if (quest.status !== CoachQuestStatus.DRAFT) {
      throw new ForbiddenException("Quest can only be changed while draft");
    }
  }

  private assertParticipantMutationAllowed(quest: QuestWithRelations) {
    if (
      quest.status === CoachQuestStatus.COMPLETED ||
      quest.status === CoachQuestStatus.CLOSED ||
      quest.status === CoachQuestStatus.CANCELLED
    ) {
      throw new ForbiddenException("Quest participants cannot be changed in this status");
    }
  }

  private assertParticipantCanBeActivated(
    quest: QuestWithRelations,
    participant: ParticipantWithRelations
  ) {
    if (
      this.isPaymentRequired(quest) &&
      participant.paymentStatus !== QuestParticipantPaymentStatus.PAID
    ) {
      throw new ForbiddenException(
        "Paid quest participants must complete payment before activation"
      );
    }
  }

  private isPaymentRequired(quest: QuestWithRelations) {
    return Boolean(quest.priceAmount && !quest.priceAmount.equals(0));
  }

  private assertPublishable(quest: QuestWithRelations) {
    if (!quest.title.trim()) {
      throw new BadRequestException("Quest title is required");
    }

    if (!quest.summary?.trim() && !quest.description?.trim()) {
      throw new BadRequestException("Quest summary or description is required");
    }

    this.assertValidDateRange(quest.startsAt, quest.endsAt);

    if (
      quest.visibility === CoachQuestVisibility.PUBLIC &&
      (quest.capacity === null || quest.capacity <= 0)
    ) {
      throw new BadRequestException("Public quest capacity must be greater than zero");
    }

    if (!/^[A-Z]{3}$/.test(quest.currencyCode)) {
      throw new BadRequestException("Currency code must be a 3-letter uppercase code");
    }

    if (
      quest.priceAmount !== null &&
      !/^\d+$/.test(quest.priceAmount.toString())
    ) {
      throw new BadRequestException("Quest price must be zero or a positive integer");
    }
  }

  private buildStartsAtFilter(query: ListCoachQuestsDto) {
    const from = query.from ? new Date(query.from) : undefined;
    const to = query.to ? new Date(query.to) : undefined;

    if (from && to && from.getTime() > to.getTime()) {
      throw new BadRequestException("from must be before to");
    }

    if (!from && !to) {
      return undefined;
    }

    return {
      ...(from ? { gte: from } : {}),
      ...(to ? { lte: to } : {})
    };
  }

  private assertValidDateRange(
    startsAt: Date | null | undefined,
    endsAt: Date | null | undefined
  ) {
    if (startsAt && endsAt && startsAt.getTime() >= endsAt.getTime()) {
      throw new BadRequestException("startsAt must be before endsAt");
    }
  }

  private parseOptionalDate(value: string | null | undefined) {
    if (!value) {
      return null;
    }

    return new Date(value);
  }

  private parsePriceAmount(value: string | null | undefined) {
    if (value === undefined || value === null) {
      return null;
    }

    return new Prisma.Decimal(value);
  }

  private normalizeRequiredText(value: string, message: string) {
    const normalized = value.trim();

    if (!normalized) {
      throw new BadRequestException(message);
    }

    return normalized;
  }

  private normalizeOptionalText(value: string | null | undefined) {
    if (value === undefined || value === null) {
      return null;
    }

    return value.trim() || null;
  }

  private readParticipantDisplayName({
    dtoName,
    activeConnection,
    athleteUser
  }: {
    dtoName: string | undefined;
    activeConnection: Prisma.CoachAthleteConnectionGetPayload<{
      include: {
        athleteUser: true;
        athleteProfile: true;
      };
    }> | null;
    athleteUser: Prisma.UserGetPayload<{
      include: {
        athleteProfile: true;
      };
    }> | null;
  }) {
    return (
      dtoName?.trim() ||
      activeConnection?.localDisplayName ||
      activeConnection?.athleteProfile?.publicName ||
      activeConnection?.athleteUser?.displayName ||
      athleteUser?.athleteProfile?.publicName ||
      athleteUser?.displayName ||
      null
    );
  }

  private readInviteState(
    hasExistingUser: boolean,
    hasActiveConnection: boolean
  ): InviteState {
    if (hasActiveConnection) {
      return "EXISTING_RELATIONSHIP";
    }

    if (hasExistingUser) {
      return "EXISTING_USER";
    }

    return "PHONE_ONLY_INVITE";
  }

  private toQuestResponse(quest: QuestWithRelations) {
    const participantCount = quest.participants.length;
    const questSessionsCount = quest.questSessions.length;
    const activeParticipantCount = quest.participants.filter(
      (participant) =>
        participant.status === QuestParticipantStatus.ACTIVE &&
        activeParticipantPaymentStatusSet.has(participant.paymentStatus)
    ).length;

    return {
      id: quest.id,
      visibility: quest.visibility,
      status: quest.status,
      title: quest.title,
      summary: quest.summary,
      description: quest.description,
      locationText: quest.locationText,
      startsAt: quest.startsAt,
      endsAt: quest.endsAt,
      capacity: quest.capacity,
      plannedSessionCount: quest.plannedSessionCount,
      priceAmount: quest.priceAmount?.toString() ?? null,
      currencyCode: quest.currencyCode,
      publishedAt: quest.publishedAt,
      createdAt: quest.createdAt,
      updatedAt: quest.updatedAt,
      sportDiscipline: {
        id: quest.sportDiscipline.id,
        code: quest.sportDiscipline.code,
        nameFa: quest.sportDiscipline.nameFa,
        nameEn: quest.sportDiscipline.nameEn
      },
      participantCount,
      activeParticipantCount,
      questSessionsCount,
      isSessionPlanComplete: questSessionsCount >= quest.plannedSessionCount
    };
  }

  private toParticipantResponse(participant: ParticipantWithRelations) {
    return {
      id: participant.id,
      coachQuestId: participant.coachQuestId,
      phone: participant.phone,
      localDisplayName: participant.localDisplayName,
      source: participant.source,
      status: participant.status,
      paymentStatus: participant.paymentStatus,
      invitedAt: participant.invitedAt,
      acceptedAt: participant.acceptedAt,
      termsAcceptedAt: participant.termsAcceptedAt,
      activatedAt: participant.activatedAt,
      cancelledAt: participant.cancelledAt,
      createdAt: participant.createdAt,
      updatedAt: participant.updatedAt,
      athleteUser: participant.athleteUser,
      athleteProfile: participant.athleteProfile,
      relationship: participant.coachAthleteConnection
        ? {
            id: participant.coachAthleteConnection.id,
            localDisplayName:
              participant.coachAthleteConnection.localDisplayName,
            phone: participant.coachAthleteConnection.phone,
            status: participant.coachAthleteConnection.status,
            accessStatus: participant.coachAthleteConnection.accessStatus,
            renewalStatus: participant.coachAthleteConnection.renewalStatus,
            sportDisciplineId:
              participant.coachAthleteConnection.sportDisciplineId
          }
        : null
    };
  }
}

function hasOwn<T extends object>(object: T, key: keyof T): boolean {
  return Object.prototype.hasOwnProperty.call(object, key);
}

function readActiveAthleteProfileId(
  user: Prisma.UserGetPayload<{
    include: {
      athleteProfile: true;
    };
  }> | null
) {
  if (user?.athleteProfile?.deletedAt === null) {
    return user.athleteProfile.id;
  }

  return undefined;
}
