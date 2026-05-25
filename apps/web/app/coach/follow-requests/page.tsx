"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { RequireRole } from "../../../components/auth";
import { ProfileAvatar } from "../../../components/profile/ProfileAvatar";
import { CoachAppShell } from "../../../components/shells";
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  LoadingSkeleton,
  PageHeader,
  Toast
} from "../../../components/ui";
import {
  acceptFollow,
  listFollowers,
  rejectFollow,
  type FollowItem
} from "../../../lib/auth-client";

const dateFormatter = new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
  dateStyle: "medium"
});

export default function CoachFollowRequestsPage() {
  return (
    <CoachAppShell title="درخواست‌های فالو">
      <RequireRole allowedRoles={["COACH"]}>
        {({ accessToken }) => (
          <CoachFollowRequestsContent accessToken={accessToken} />
        )}
      </RequireRole>
    </CoachAppShell>
  );
}

function CoachFollowRequestsContent({ accessToken }: { accessToken: string }) {
  const [items, setItems] = useState<FollowItem[]>([]);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [activeFollowId, setActiveFollowId] = useState<string | null>(null);

  async function loadRequests() {
    setIsLoading(true);
    setError("");
    setSuccess("");

    try {
      const response = await listFollowers(accessToken, "PENDING");

      setItems(response.items);
    } catch {
      setError("درخواست‌ها دریافت نشدند.");
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadRequests();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessToken]);

  async function handleAccept(follow: FollowItem) {
    await updateRequest(follow, "accept");
  }

  async function handleReject(follow: FollowItem) {
    await updateRequest(follow, "reject");
  }

  async function updateRequest(
    follow: FollowItem,
    decision: "accept" | "reject"
  ) {
    if (activeFollowId) {
      return;
    }

    setActiveFollowId(follow.id);
    setError("");
    setSuccess("");

    try {
      if (decision === "accept") {
        await acceptFollow(accessToken, follow.id);
        setSuccess("درخواست فالو پذیرفته شد.");
      } else {
        await rejectFollow(accessToken, follow.id);
        setSuccess("درخواست فالو رد شد.");
      }

      setItems((current) => current.filter((item) => item.id !== follow.id));
    } catch {
      setError("ثبت پاسخ انجام نشد. دوباره تلاش کن.");
    } finally {
      setActiveFollowId(null);
    }
  }

  return (
    <div className="flex flex-col gap-4" dir="rtl">
      <PageHeader
        description="درخواست‌های دنبال کردن پروفایل مربی را بررسی کن."
        title="درخواست‌های فالو"
      />

      {success ? (
        <Toast description={success} title="ثبت شد" tone="success" />
      ) : null}

      {isLoading ? <FollowRequestsLoadingState /> : null}

      {!isLoading && error ? (
        <ErrorState
          action={<Button onClick={() => void loadRequests()}>تلاش دوباره</Button>}
          description={error}
          title="خطا"
        />
      ) : null}

      {!isLoading && !error ? (
        items.length ? (
          <section className="grid gap-3">
            {items.map((follow) => (
              <FollowRequestCard
                activeFollowId={activeFollowId}
                follow={follow}
                key={follow.id}
                onAccept={() => void handleAccept(follow)}
                onReject={() => void handleReject(follow)}
              />
            ))}
          </section>
        ) : (
          <EmptyState title="درخواست فالوی جدیدی نداری." />
        )
      ) : null}
    </div>
  );
}

function FollowRequestCard({
  activeFollowId,
  follow,
  onAccept,
  onReject
}: {
  activeFollowId: string | null;
  follow: FollowItem;
  onAccept: () => void;
  onReject: () => void;
}) {
  const followerName = readFollowerName(follow);
  const athleteProfileHref = follow.follower.athleteProfileId
    ? `/coach/athletes/profiles/${follow.follower.athleteProfileId}`
    : null;
  const isSubmitting = activeFollowId === follow.id;
  const isOtherSubmitting = Boolean(activeFollowId) && !isSubmitting;

  return (
    <Card className="grid gap-4 p-4">
      <div className="flex items-center gap-3">
        {athleteProfileHref ? (
          <Link
            aria-label={`مشاهده پروفایل ${followerName}`}
            className="shrink-0 rounded-full focus:outline-none focus:ring-2 focus:ring-action focus:ring-offset-2"
            href={athleteProfileHref}
          >
            <ProfileAvatar
              avatarUrl={follow.follower.avatarUrl}
              imageAlt="تصویر پروفایل ورزشکار"
              name={followerName}
            />
          </Link>
        ) : (
          <ProfileAvatar
            avatarUrl={follow.follower.avatarUrl}
            imageAlt="تصویر پروفایل ورزشکار"
            name={followerName}
          />
        )}
        <div className="min-w-0 flex-1">
          {athleteProfileHref ? (
            <Link
              className="block truncate text-ql-card-title text-foreground underline-offset-4 hover:text-action hover:underline"
              href={athleteProfileHref}
            >
              {followerName}
            </Link>
          ) : (
            <p className="truncate text-ql-card-title text-foreground">
              {followerName}
            </p>
          )}
          <div className="mt-1 flex flex-wrap gap-x-2 gap-y-1 text-ql-meta text-secondary">
            {follow.follower.city ? <span>{follow.follower.city}</span> : null}
            <span>{formatRequestedAt(follow.requestedAt)}</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <Button disabled={isSubmitting || isOtherSubmitting} onClick={onAccept}>
          {isSubmitting ? "در حال ثبت..." : "قبول"}
        </Button>
        <Button
          disabled={isSubmitting || isOtherSubmitting}
          variant="secondary"
          onClick={onReject}
        >
          رد
        </Button>
      </div>
    </Card>
  );
}

function FollowRequestsLoadingState() {
  return (
    <div className="grid gap-3">
      <LoadingSkeleton className="h-28 w-full" />
      <LoadingSkeleton className="h-28 w-full" />
    </div>
  );
}

function readFollowerName(follow: FollowItem) {
  return follow.follower.publicName || follow.follower.displayName || "ورزشکار";
}

function formatRequestedAt(value: string) {
  return `درخواست: ${dateFormatter.format(new Date(value))}`;
}
