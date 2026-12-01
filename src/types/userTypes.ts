export type Role = "organizer" | "attendee";

export const USER_ROLES = {
  attendee: "attendee",
  organizer: "organizer",
} as const;
