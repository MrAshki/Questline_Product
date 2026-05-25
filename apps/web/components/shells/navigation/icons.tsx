import type { SVGProps } from "react";
import type { NavIconName } from "./types";

type NavIconProps = SVGProps<SVGSVGElement> & {
  name: NavIconName;
};

const navIconPaths: Record<NavIconName, { path: string; strokeWidth?: string }> = {
  calendar: {
    path: "M8 2.5v4M16 2.5v4M3.5 9.5h17M5.5 5.5h13a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2v-11a2 2 0 0 1 2-2ZM8 13h.01M12 13h.01M16 13h.01M8 16.5h.01M12 16.5h.01"
  },
  dashboard: {
    path: "M4.5 5.5h6v5h-6v-5ZM13.5 5.5h6v3.5h-6v-3.5ZM4.5 13.5h6v5h-6v-5ZM13.5 12h6v6.5h-6V12Z"
  },
  home: {
    path: "M3.5 11.5 12 4l8.5 7.5M5.5 10.5V20h13v-9.5M9.5 20v-5h5v5"
  },
  "more-horizontal": {
    path: "M5 12h.01M12 12h.01M19 12h.01",
    strokeWidth: "3"
  }
};

export function NavIcon({ name, ...props }: NavIconProps) {
  const icon = navIconPaths[name];

  return (
    <svg
      aria-hidden="true"
      fill="none"
      height="22"
      viewBox="0 0 24 24"
      width="22"
      xmlns="http://www.w3.org/2000/svg"
      {...props}
    >
      <path
        d={icon.path}
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={icon.strokeWidth ?? "1.9"}
      />
    </svg>
  );
}
