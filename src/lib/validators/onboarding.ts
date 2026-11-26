export const BUSINESS_CATEGORIES = [
  "Clinic",
  "Salon",
  "Coaching",
  "Retail",
  "Other",
] as const;

export type BusinessCategory = (typeof BUSINESS_CATEGORIES)[number];

export const DAYS_OF_WEEK = [
  { key: "monday", label: "Monday" },
  { key: "tuesday", label: "Tuesday" },
  { key: "wednesday", label: "Wednesday" },
  { key: "thursday", label: "Thursday" },
  { key: "friday", label: "Friday" },
  { key: "saturday", label: "Saturday" },
  { key: "sunday", label: "Sunday" },
] as const;

export type DayKey = (typeof DAYS_OF_WEEK)[number]["key"];

export interface DaySchedule {
  enabled: boolean;
  open: string;
  close: string;
}

export type WorkingHours = Record<DayKey, DaySchedule>;

export interface ServiceInput {
  name: string;
  durationMinutes: number;
  price: number;
}

export interface OnboardingPayload {
  name: string;
  category: BusinessCategory;
  workingHours: WorkingHours;
  welcomeMessage: string;
  services: ServiceInput[];
}

export const DEFAULT_WORKING_HOURS: WorkingHours = {
  monday: { enabled: true, open: "09:00", close: "17:00" },
  tuesday: { enabled: true, open: "09:00", close: "17:00" },
  wednesday: { enabled: true, open: "09:00", close: "17:00" },
  thursday: { enabled: true, open: "09:00", close: "17:00" },
  friday: { enabled: true, open: "09:00", close: "17:00" },
  saturday: { enabled: false, open: "10:00", close: "14:00" },
  sunday: { enabled: false, open: "10:00", close: "14:00" },
};

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

export function validateOnboardingPayload(
  raw: unknown
): { ok: true; data: OnboardingPayload } | { ok: false; error: string } {
  if (!raw || typeof raw !== "object") {
    return { ok: false, error: "Invalid request payload." };
  }

  const body = raw as Record<string, unknown>;
  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (name.length < 2) {
    return {
      ok: false,
      error: "Business name must be at least 2 characters.",
    };
  }

  const category = body.category;
  if (
    typeof category !== "string" ||
    !BUSINESS_CATEGORIES.includes(category as BusinessCategory)
  ) {
    return { ok: false, error: "Please select a valid business category." };
  }

  const welcomeMessage =
    typeof body.welcomeMessage === "string" ? body.welcomeMessage.trim() : "";
  if (welcomeMessage.length < 5) {
    return {
      ok: false,
      error: "Welcome message must be at least 5 characters.",
    };
  }

  const rawHours = body.workingHours as Record<string, unknown> | undefined;
  if (!rawHours || typeof rawHours !== "object") {
    return { ok: false, error: "Working hours are required." };
  }

  const workingHours = {} as WorkingHours;
  let hasOpenDay = false;

  for (const { key, label } of DAYS_OF_WEEK) {
    const entry = rawHours[key] as Record<string, unknown> | undefined;
    if (!entry || typeof entry !== "object") {
      return { ok: false, error: `Missing schedule for ${label}.` };
    }

    const enabled = Boolean(entry.enabled);
    const open = typeof entry.open === "string" ? entry.open : "";
    const close = typeof entry.close === "string" ? entry.close : "";

    if (enabled) {
      hasOpenDay = true;
      if (!TIME_PATTERN.test(open) || !TIME_PATTERN.test(close)) {
        return {
          ok: false,
          error: `Please enter valid opening and closing times for ${label}.`,
        };
      }
      if (open >= close) {
        return {
          ok: false,
          error: `Closing time must be after opening time on ${label}.`,
        };
      }
    }

    workingHours[key] = { enabled, open, close };
  }

  if (!hasOpenDay) {
    return {
      ok: false,
      error: "Please enable at least one working day.",
    };
  }

  if (!Array.isArray(body.services) || body.services.length === 0) {
    return { ok: false, error: "Please add at least one service." };
  }

  const services: ServiceInput[] = [];
  for (let i = 0; i < body.services.length; i++) {
    const item = body.services[i] as Record<string, unknown>;
    const serviceName = typeof item?.name === "string" ? item.name.trim() : "";
    const durationMinutes = Number(item?.durationMinutes);
    const price = Number(item?.price);

    if (!serviceName) {
      return {
        ok: false,
        error: `Service #${i + 1} needs a name.`,
      };
    }
    if (!Number.isInteger(durationMinutes) || durationMinutes <= 0) {
      return {
        ok: false,
        error: `Service "${serviceName}" duration must be a positive whole number of minutes.`,
      };
    }
    if (!Number.isFinite(price) || price < 0) {
      return {
        ok: false,
        error: `Service "${serviceName}" price must be 0 or greater.`,
      };
    }

    services.push({
      name: serviceName,
      durationMinutes,
      price: Math.round(price * 100) / 100,
    });
  }

  return {
    ok: true,
    data: {
      name,
      category: category as BusinessCategory,
      workingHours,
      welcomeMessage,
      services,
    },
  };
}
