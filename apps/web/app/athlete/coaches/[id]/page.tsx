"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { RequireRole } from "../../../../components/auth";
import { ProfileAvatar } from "../../../../components/profile/ProfileAvatar";
import { AthleteAppShell } from "../../../../components/shells";
import {
  Badge,
  Button,
  Card,
  ErrorState,
  LoadingSkeleton,
  PageHeader,
  Toast
} from "../../../../components/ui";
import {
  getCoachProfile,
  requestFollow,
  type CoachPublicProfile,
  type FollowStatus
} from "../../../../lib/auth-client";

type FollowButtonState = {
  disabled: boolean;
  label: string;
  variant: "primary" | "secondary";
};

const followButtonStates: Record<FollowStatus, FollowButtonState> = {
  PENDING: {
    disabled: true,
    label: "در انتظار تایید",
    variant: "secondary"
  },
  ACCEPTED: {
    disabled: true,
    label: "دنبال می‌کنی",
    variant: "secondary"
  },
  REJECTED: {
    disabled: false,
    label: "دنبال کردن",
    variant: "primary"
  },
  CANCELLED: {
    disabled: false,
    label: "دنبال کردن",
    variant: "primary"
  },
  BLOCKED: {
    disabled: true,
    label: "در دسترس نیست",
    variant: "secondary"
  }
};

export default function AthleteCoachProfilePage() {
  return (
    <AthleteAppShell title="پروفایل مربی">
      <RequireRole allowedRoles={["ATHLETE"]}>
        {({ accessToken }) => (
          <AthleteCoachProfileContent accessToken={accessToken} />
        )}
      </RequireRole>
    </AthleteAppShell>
  );
}

function AthleteCoachProfileContent({ accessToken }: { accessToken: string }) {
  const params = useParams<{ id: string }>();
  const coachProfileId = params.id;
  const [profile, setProfile] = useState<CoachPublicProfile | null>(null);
  const [error, setError] = useState("");
  const [followError, setFollowError] = useState("");
  const [success, setSuccess] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isFollowing, setIsFollowing] = useState(false);

  async function loadProfile() {
    setIsLoading(true);
    setError("");
    setFollowError("");

    try {
      setProfile(await getCoachProfile(accessToken, coachProfileId));
    } catch {
      setError("پروفایل مربی در دسترس نیست.");
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadProfile();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessToken, coachProfileId]);

  async function handleFollow() {
    if (!profile || isFollowing) {
      return;
    }

    setIsFollowing(true);
    setFollowError("");
    setSuccess("");

    try {
      const follow = await requestFollow(accessToken, profile.userId);

      setProfile((current) =>
        current
          ? {
              ...current,
              viewerFollow: {
                id: follow.id,
                status: follow.status
              }
            }
          : current
      );
      setSuccess(readFollowSuccess(follow.status));
    } catch {
      setFollowError("درخواست دنبال کردن ثبت نشد. دوباره تلاش کن.");
    } finally {
      setIsFollowing(false);
    }
  }

  const pageTitle = useMemo(
    () => (profile ? readCoachName(profile) : "پروفایل مربی"),
    [profile]
  );

  return (
    <div className="flex flex-col gap-4" dir="rtl">
      <PageHeader
        action={
          <Link
            className="text-ql-body font-medium text-secondary"
            href="/athlete/quests"
          >
            بازگشت
          </Link>
        }
        description="اطلاعات عمومی مربی را ببین و در صورت تمایل او را دنبال کن."
        title={pageTitle}
      />

      {isLoading ? <CoachProfileLoadingState /> : null}

      {!isLoading && error ? (
        <ErrorState
          action={<Button onClick={() => void loadProfile()}>تلاش دوباره</Button>}
          description={error}
          title="خطا"
        />
      ) : null}

      {!isLoading && !error && profile ? (
        <>
          {success ? (
            <Toast description={success} title="ثبت شد" tone="success" />
          ) : null}
          {followError ? (
            <Toast description={followError} title="خطا" tone="danger" />
          ) : null}
          <CoachProfileCard
            isFollowing={isFollowing}
            profile={profile}
            onFollow={() => void handleFollow()}
          />
          <CoachBioCard profile={profile} />
        </>
      ) : null}
    </div>
  );
}

function CoachProfileCard({
  isFollowing,
  onFollow,
  profile
}: {
  isFollowing: boolean;
  onFollow: () => void;
  profile: CoachPublicProfile;
}) {
  const coachName = readCoachName(profile);
  const followState = readFollowButtonState(profile.viewerFollow?.status);

  return (
    <Card className="grid gap-5 p-4">
      <div className="flex items-center gap-4">
        <ProfileAvatar
          avatarUrl={profile.avatarUrl}
          imageAlt="تصویر پروفایل مربی"
          name={coachName}
          size="lg"
        />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="truncate font-heading text-xl font-bold text-foreground">
              {coachName}
            </h1>
            <Badge tone={readVisibilityTone(profile)}>
              {readVisibilityLabel(profile)}
            </Badge>
          </div>
          {profile.city ? (
            <p className="mt-2 text-ql-body text-secondary">{profile.city}</p>
          ) : null}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <Button
          disabled={followState.disabled || isFollowing}
          variant={followState.variant}
          onClick={onFollow}
        >
          {isFollowing ? "در حال ثبت..." : followState.label}
        </Button>
        <Button disabled variant="secondary">
          ارسال پیام
        </Button>
      </div>

      <p className="text-ql-meta text-muted">
        پیام‌رسانی بعداً فعال می‌شود.
      </p>
    </Card>
  );
}

function CoachBioCard({ profile }: { profile: CoachPublicProfile }) {
  const hasBio = Boolean(profile.bio?.trim());
  const isPrivatePreview = profile.visibilityLevel === "PRIVATE_PREVIEW";

  return (
    <Card>
      <p className="text-ql-card-title text-foreground">معرفی مربی</p>
      <p className="mt-2 whitespace-pre-line text-ql-body text-secondary">
        {hasBio
          ? profile.bio
          : isPrivatePreview
            ? "اطلاعات بیشتر این پروفایل خصوصی است."
            : "معرفی ثبت نشده است."}
      </p>
    </Card>
  );
}

function CoachProfileLoadingState() {
  return (
    <div className="grid gap-3">
      <LoadingSkeleton className="h-52 w-full" />
      <LoadingSkeleton className="h-28 w-full" />
    </div>
  );
}

function readCoachName(profile: CoachPublicProfile) {
  return profile.publicName || profile.displayName || "مربی";
}

function readFollowButtonState(
  status: FollowStatus | undefined
): FollowButtonState {
  if (!status) {
    return {
      disabled: false,
      label: "دنبال کردن",
      variant: "primary"
    };
  }

  return followButtonStates[status];
}

function readFollowSuccess(status: FollowStatus) {
  if (status === "PENDING") {
    return "درخواست دنبال کردن برای مربی ثبت شد.";
  }

  if (status === "ACCEPTED") {
    return "اکنون این مربی را دنبال می‌کنی.";
  }

  return "درخواست دنبال کردن به‌روزرسانی شد.";
}

function readVisibilityLabel(profile: CoachPublicProfile) {
  if (profile.visibilityLevel === "PRIVATE_PREVIEW") {
    return "پیش‌نمایش خصوصی";
  }

  return profile.profileVisibility === "PUBLIC"
    ? "پروفایل عمومی"
    : "پروفایل خصوصی";
}

function readVisibilityTone(
  profile: CoachPublicProfile
): "neutral" | "accent" {
  return profile.visibilityLevel === "PRIVATE_PREVIEW" ? "neutral" : "accent";
}
