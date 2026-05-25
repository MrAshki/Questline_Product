"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { RequireRole } from "../../../../../components/auth";
import { ProfileAvatar } from "../../../../../components/profile/ProfileAvatar";
import { CoachAppShell } from "../../../../../components/shells";
import {
  Badge,
  Button,
  Card,
  ErrorState,
  LoadingSkeleton,
  PageHeader,
  Toast
} from "../../../../../components/ui";
import {
  acceptFollow,
  getCoachAthleteProfilePreview,
  rejectFollow,
  type CoachAthleteProfilePreview,
  type FollowStatus
} from "../../../../../lib/auth-client";

type ProfileAction = {
  description: string;
  tone: "neutral" | "success" | "warning";
};

const settledActionCopy: Partial<Record<FollowStatus, ProfileAction>> = {
  REJECTED: {
    description: "این درخواست رد شده است.",
    tone: "neutral"
  },
  CANCELLED: {
    description: "این درخواست دیگر فعال نیست.",
    tone: "neutral"
  },
  BLOCKED: {
    description: "اقدامی برای این درخواست در دسترس نیست.",
    tone: "neutral"
  }
};

export default function CoachAthleteProfilePreviewPage() {
  return (
    <CoachAppShell title="پروفایل ورزشکار">
      <RequireRole allowedRoles={["COACH"]}>
        {({ accessToken }) => (
          <CoachAthleteProfilePreviewContent accessToken={accessToken} />
        )}
      </RequireRole>
    </CoachAppShell>
  );
}

function CoachAthleteProfilePreviewContent({
  accessToken
}: {
  accessToken: string;
}) {
  const params = useParams<{ id: string }>();
  const athleteProfileId = params.id;
  const [profile, setProfile] = useState<CoachAthleteProfilePreview | null>(
    null
  );
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [success, setSuccess] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [activeDecision, setActiveDecision] = useState<
    "accept" | "reject" | null
  >(null);

  async function loadProfile() {
    setIsLoading(true);
    setError("");
    setActionError("");
    setSuccess("");

    try {
      setProfile(
        await getCoachAthleteProfilePreview(accessToken, athleteProfileId)
      );
    } catch {
      setError("پروفایل ورزشکار در دسترس نیست.");
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadProfile();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessToken, athleteProfileId]);

  async function handleDecision(decision: "accept" | "reject") {
    if (!profile?.viewerFollowRequest || activeDecision) {
      return;
    }

    setActiveDecision(decision);
    setActionError("");
    setSuccess("");

    try {
      const follow =
        decision === "accept"
          ? await acceptFollow(accessToken, profile.viewerFollowRequest.id)
          : await rejectFollow(accessToken, profile.viewerFollowRequest.id);

      setProfile((current) =>
        current
          ? {
              ...current,
              viewerFollowRequest: current.viewerFollowRequest
                ? {
                    ...current.viewerFollowRequest,
                    status: follow.status
                  }
                : null
            }
          : current
      );
      setSuccess(
        decision === "accept"
          ? "درخواست فالو پذیرفته شد."
          : "درخواست فالو رد شد."
      );
    } catch {
      setActionError("ثبت پاسخ انجام نشد. دوباره تلاش کن.");
    } finally {
      setActiveDecision(null);
    }
  }

  const pageTitle = useMemo(
    () => (profile ? readAthleteName(profile) : "پروفایل ورزشکار"),
    [profile]
  );

  return (
    <div className="flex flex-col gap-4" dir="rtl">
      <PageHeader
        action={
          <Link
            className="text-ql-body font-medium text-secondary"
            href="/coach/follow-requests"
          >
            بازگشت
          </Link>
        }
        description="پیش‌نمایش امن پروفایل ورزشکار برای بررسی درخواست فالو."
        title={pageTitle}
      />

      {isLoading ? <AthleteProfileLoadingState /> : null}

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
          {actionError ? (
            <Toast description={actionError} title="خطا" tone="danger" />
          ) : null}

          <AthleteProfileCard
            activeDecision={activeDecision}
            profile={profile}
            onAccept={() => void handleDecision("accept")}
            onReject={() => void handleDecision("reject")}
          />

          {profile.visibilityLevel === "PRIVATE_PREVIEW" ? (
            <Card>
              <p className="text-ql-card-title text-foreground">
                پیش‌نمایش محدود
              </p>
              <p className="mt-2 text-ql-body text-secondary">
                این پروفایل خصوصی است و فقط اطلاعات عمومی امن نمایش داده می‌شود.
              </p>
            </Card>
          ) : null}
        </>
      ) : null}
    </div>
  );
}

function AthleteProfileCard({
  activeDecision,
  onAccept,
  onReject,
  profile
}: {
  activeDecision: "accept" | "reject" | null;
  onAccept: () => void;
  onReject: () => void;
  profile: CoachAthleteProfilePreview;
}) {
  const athleteName = readAthleteName(profile);

  return (
    <Card className="grid gap-5 p-4">
      <div className="flex items-center gap-4">
        <ProfileAvatar
          avatarUrl={profile.avatarUrl}
          imageAlt="تصویر پروفایل ورزشکار"
          name={athleteName}
          size="lg"
        />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="truncate font-heading text-xl font-bold text-foreground">
              {athleteName}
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

      <ProfileActions
        activeDecision={activeDecision}
        profile={profile}
        onAccept={onAccept}
        onReject={onReject}
      />
    </Card>
  );
}

function ProfileActions({
  activeDecision,
  onAccept,
  onReject,
  profile
}: {
  activeDecision: "accept" | "reject" | null;
  onAccept: () => void;
  onReject: () => void;
  profile: CoachAthleteProfilePreview;
}) {
  const request = profile.viewerFollowRequest;

  if (!request) {
    return (
      <p className="text-ql-body text-secondary">
        درخواستی برای بررسی وجود ندارد.
      </p>
    );
  }

  if (request.status === "PENDING") {
    return (
      <div className="grid grid-cols-2 gap-2">
        <Button disabled={Boolean(activeDecision)} onClick={onAccept}>
          {activeDecision === "accept" ? "در حال ثبت..." : "قبول درخواست"}
        </Button>
        <Button
          disabled={Boolean(activeDecision)}
          variant="secondary"
          onClick={onReject}
        >
          {activeDecision === "reject" ? "در حال ثبت..." : "رد"}
        </Button>
      </div>
    );
  }

  if (request.status === "ACCEPTED") {
    return (
      <div className="grid gap-2">
        <div className="grid grid-cols-2 gap-2">
          <Button disabled variant="secondary">
            دنبال می‌کنید
          </Button>
          <Button disabled variant="secondary">
            ارسال پیام
          </Button>
        </div>
        <p className="text-ql-meta text-muted">
          پیام‌رسانی بعداً فعال می‌شود.
        </p>
      </div>
    );
  }

  const copy = settledActionCopy[request.status] ?? {
    description: "اقدامی برای این درخواست وجود ندارد.",
    tone: "neutral"
  };

  return <Toast description={copy.description} title="وضعیت درخواست" tone={copy.tone} />;
}

function AthleteProfileLoadingState() {
  return (
    <div className="grid gap-3">
      <LoadingSkeleton className="h-52 w-full" />
      <LoadingSkeleton className="h-24 w-full" />
    </div>
  );
}

function readAthleteName(profile: CoachAthleteProfilePreview) {
  return profile.publicName || profile.displayName || "ورزشکار";
}

function readVisibilityLabel(profile: CoachAthleteProfilePreview) {
  if (profile.visibilityLevel === "PRIVATE_PREVIEW") {
    return "پیش‌نمایش خصوصی";
  }

  return profile.profileVisibility === "PUBLIC"
    ? "پروفایل عمومی"
    : "پروفایل خصوصی";
}

function readVisibilityTone(
  profile: CoachAthleteProfilePreview
): "neutral" | "accent" {
  return profile.visibilityLevel === "PRIVATE_PREVIEW" ? "neutral" : "accent";
}
