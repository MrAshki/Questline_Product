"use client";

/* eslint-disable @next/next/no-img-element */

import { useEffect, useState } from "react";

type ProfileAvatarProps = {
  avatarUrl?: string | null;
  className?: string;
  imageAlt?: string;
  name?: string | null;
  size?: "md" | "lg";
};

const sizeClasses: Record<NonNullable<ProfileAvatarProps["size"]>, string> = {
  md: "size-11 text-base",
  lg: "size-24 text-2xl"
};

function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

export function ProfileAvatar({
  avatarUrl,
  className,
  imageAlt = "Profile avatar",
  name,
  size = "md"
}: ProfileAvatarProps) {
  const [hasImageError, setHasImageError] = useState(false);
  const trimmedAvatarUrl = avatarUrl?.trim() ?? "";
  const initial = name?.trim().slice(0, 1) || "?";
  const hasInitial = initial !== "?";
  const shouldShowImage = Boolean(trimmedAvatarUrl) && !hasImageError;

  useEffect(() => {
    setHasImageError(false);
  }, [trimmedAvatarUrl]);

  return (
    <span
      className={cn(
        "grid shrink-0 place-items-center overflow-hidden rounded-full border border-border bg-surface-soft font-bold text-secondary shadow-soft ring-4 ring-surface",
        sizeClasses[size],
        className
      )}
    >
      {shouldShowImage ? (
        <img
          alt={imageAlt}
          className="h-full w-full rounded-full object-cover"
          decoding="async"
          src={trimmedAvatarUrl}
          onError={() => setHasImageError(true)}
        />
      ) : hasInitial ? (
        <span aria-hidden="true">{initial}</span>
      ) : (
        <svg
          aria-hidden="true"
          className="h-[46%] w-[46%]"
          fill="none"
          viewBox="0 0 24 24"
        >
          <path
            d="M16 20a4 4 0 0 0-8 0M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.9"
          />
        </svg>
      )}
    </span>
  );
}
