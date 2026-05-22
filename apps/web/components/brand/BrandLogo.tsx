import Image from "next/image";

type BrandLogoProps = {
  className?: string;
  imageClassName?: string;
  size?: "sm" | "md" | "lg" | "hero";
  tone?: "dark" | "light";
  variant?: "full" | "mark";
};

const logoSrc = {
  dark: {
    full: "/brand/logo/questline-logo-dark-full.png",
    mark: "/brand/logo/questline-logo-dark-mark.png"
  },
  light: {
    full: "/brand/logo/questline-logo-light-full.png",
    mark: "/brand/logo/questline-logo-light-mark.png"
  }
};

const markSizeClass = {
  sm: "size-6",
  md: "size-8",
  lg: "size-12",
  hero: "size-16"
};

const markImageSizeClass = {
  sm: "size-8",
  md: "size-11",
  lg: "size-16",
  hero: "size-20"
};

const fullSizeClass = {
  sm: "h-12 w-24",
  md: "h-20 w-32",
  lg: "h-32 w-40",
  hero: "h-40 w-44"
};

const fullImageSizeClass = {
  sm: "size-24 -translate-y-5",
  md: "size-32 -translate-y-5",
  lg: "size-40 -translate-y-4",
  hero: "size-40"
};

function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

export function BrandLogo({
  className,
  imageClassName,
  size = "md",
  tone = "dark",
  variant = "full"
}: BrandLogoProps) {
  const isMark = variant === "mark";

  if (!isMark) {
    return (
      <span
        className={cn(
          "relative inline-flex shrink-0 items-start justify-center overflow-hidden",
          fullSizeClass[size],
          className
        )}
      >
        <Image
          alt="QuestLine"
          className={cn(
            "max-w-none object-contain",
            fullImageSizeClass[size],
            imageClassName
          )}
          draggable={false}
          height={500}
          priority={tone === "light"}
          src={logoSrc[tone][variant]}
          width={500}
        />
      </span>
    );
  }

  return (
    <span
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center overflow-hidden",
        markSizeClass[size],
        className
      )}
    >
      <Image
        alt="QuestLine"
        className={cn("max-w-none object-contain", markImageSizeClass[size], imageClassName)}
        height={500}
        draggable={false}
        priority={false}
        src={logoSrc[tone][variant]}
        width={500}
      />
    </span>
  );
}
