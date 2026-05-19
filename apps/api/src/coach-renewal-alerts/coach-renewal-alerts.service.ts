import { ForbiddenException, Injectable } from "@nestjs/common";
import {
  AccessStatus,
  CoachAthleteConnectionStatus,
  CoachVerificationStatus,
  RenewalStatus,
  UserRole
} from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import type { SafeUser } from "../users/users.service";

type AlertType =
  | "ACCESS_LIMITED"
  | "ACCESS_ENDED"
  | "RENEWAL_REQUIRED"
  | "NEAR_END"
  | "PERIOD_ENDED"
  | "LOW_SESSIONS";
type AlertSeverity = "info" | "warning" | "danger";

type RenewalAlertConnectionRow = {
  id: string;
  localDisplayName: string;
  phone: string;
  packageTotalSessions: number | null;
  packageUsedSessions: number | null;
  currentPeriodEndsAt: Date | null;
  renewalStatus: RenewalStatus;
  accessStatus: AccessStatus;
  athleteDisplayName: string | null;
  sportDisciplineId: string;
  sportDisciplineCode: string;
  sportDisciplineNameFa: string;
  sportDisciplineNameEn: string | null;
};

type AlertDraft = {
  type: AlertType;
  severity: AlertSeverity;
  title: string;
  description: string;
};

@Injectable()
export class CoachRenewalAlertsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(user: SafeUser) {
    const coachProfile = await this.readApprovedCoachProfile(user);
    const rows = await this.readActiveConnections(coachProfile.id);
    const items = rows.flatMap((connection) =>
      this.buildAlertsForConnection(connection)
    );

    return {
      items,
      total: items.length
    };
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

  private async readActiveConnections(coachProfileId: string) {
    const connections = await this.prisma.coachAthleteConnection.findMany({
      where: {
        coachProfileId,
        deletedAt: null,
        status: CoachAthleteConnectionStatus.ACTIVE
      },
      orderBy: {
        updatedAt: "desc"
      },
      select: {
        id: true,
        localDisplayName: true,
        phone: true,
        packageTotalSessions: true,
        packageUsedSessions: true,
        currentPeriodEndsAt: true,
        renewalStatus: true,
        accessStatus: true,
        athleteUser: {
          select: {
            displayName: true
          }
        },
        sportDiscipline: {
          select: {
            id: true,
            code: true,
            nameFa: true,
            nameEn: true
          }
        }
      }
    });

    return connections.map((connection) => ({
      id: connection.id,
      localDisplayName: connection.localDisplayName,
      phone: connection.phone,
      packageTotalSessions: connection.packageTotalSessions,
      packageUsedSessions: connection.packageUsedSessions,
      currentPeriodEndsAt: connection.currentPeriodEndsAt,
      renewalStatus: connection.renewalStatus,
      accessStatus: connection.accessStatus,
      athleteDisplayName: connection.athleteUser?.displayName ?? null,
      sportDisciplineId: connection.sportDiscipline.id,
      sportDisciplineCode: connection.sportDiscipline.code,
      sportDisciplineNameFa: connection.sportDiscipline.nameFa,
      sportDisciplineNameEn: connection.sportDiscipline.nameEn
    }));
  }

  private buildAlertsForConnection(connection: RenewalAlertConnectionRow) {
    const remainingSessions = this.calculateRemainingSessions(connection);
    const alertDrafts = this.buildAlertDrafts(connection, remainingSessions);

    return alertDrafts.map((alert) => ({
      id: `${connection.id}:${alert.type}`,
      relationshipId: connection.id,
      type: alert.type,
      severity: alert.severity,
      title: alert.title,
      description: alert.description,
      athlete: {
        localDisplayName: connection.localDisplayName,
        phone: connection.phone,
        ...(connection.athleteDisplayName
          ? { displayName: connection.athleteDisplayName }
          : {})
      },
      sportDiscipline: {
        id: connection.sportDisciplineId,
        code: connection.sportDisciplineCode,
        nameFa: connection.sportDisciplineNameFa,
        nameEn: connection.sportDisciplineNameEn
      },
      remainingSessions,
      currentPeriodEndsAt: connection.currentPeriodEndsAt,
      renewalStatus: connection.renewalStatus,
      accessStatus: connection.accessStatus
    }));
  }

  private buildAlertDrafts(
    connection: RenewalAlertConnectionRow,
    remainingSessions: number | null
  ): AlertDraft[] {
    const alerts: AlertDraft[] = [];
    const now = new Date();

    if (connection.accessStatus === "LIMITED") {
      alerts.push({
        type: "ACCESS_LIMITED",
        severity: "warning",
        title: "Relationship access is limited",
        description: "This active relationship has limited access."
      });
    }

    if (connection.accessStatus === "ENDED") {
      alerts.push({
        type: "ACCESS_ENDED",
        severity: "danger",
        title: "Relationship access has ended",
        description: "This active relationship has ended access."
      });
    }

    if (connection.renewalStatus === "RENEWAL_REQUIRED") {
      alerts.push({
        type: "RENEWAL_REQUIRED",
        severity: "warning",
        title: "Renewal is required",
        description: "This active relationship requires renewal."
      });
    }

    if (connection.renewalStatus === "NEAR_END") {
      alerts.push({
        type: "NEAR_END",
        severity:
          remainingSessions !== null && remainingSessions <= 2
            ? "warning"
            : "info",
        title: "Relationship is near its package end",
        description: "This active relationship is approaching renewal."
      });
    }

    if (
      connection.currentPeriodEndsAt &&
      connection.currentPeriodEndsAt.getTime() < now.getTime()
    ) {
      alerts.push({
        type: "PERIOD_ENDED",
        severity: "danger",
        title: "Current period has ended",
        description: "The current access period for this relationship has ended."
      });
    }

    if (remainingSessions !== null && remainingSessions <= 2) {
      alerts.push({
        type: "LOW_SESSIONS",
        severity: "warning",
        title: "Few package sessions remain",
        description: "This active relationship has two or fewer sessions remaining."
      });
    }

    return alerts;
  }

  private calculateRemainingSessions(
    connection: RenewalAlertConnectionRow
  ): number | null {
    if (connection.packageTotalSessions === null) {
      return null;
    }

    return Math.max(
      connection.packageTotalSessions - (connection.packageUsedSessions ?? 0),
      0
    );
  }
}
