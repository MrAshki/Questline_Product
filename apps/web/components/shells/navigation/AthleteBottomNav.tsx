import type { RoleNavItem } from "./types";

export const athleteBottomNavItems: RoleNavItem[] = [
  { href: "/athlete/dashboard", icon: "home", label: "خانه" },
  { href: "/athlete/calendar", icon: "calendar", label: "تقویم" }
];

export function AthleteBottomNav() {
  return null;
}
