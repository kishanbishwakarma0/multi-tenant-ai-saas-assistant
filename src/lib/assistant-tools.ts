import { Type, type FunctionDeclaration } from "@google/genai";
import { prisma } from "@/lib/prisma";
import type { DayKey, WorkingHours } from "@/lib/validators/onboarding";

export interface OrganizationServiceInfo {
  id: string;
  name: string;
  description: string | null;
  durationMinutes: number;
  price: number;
}

export interface ToolExecutionContext {
  organizationId: string;
  workingHours: WorkingHours | null;
  services: OrganizationServiceInfo[];
}

export const ASSISTANT_TOOL_DECLARATIONS: FunctionDeclaration[] = [
  {
    name: "checkAvailableSlots",
    description:
      "Check available appointment time slots for a specific date based on the organization's working hours and existing bookings.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        date: {
          type: Type.STRING,
          description: "Target date in YYYY-MM-DD format (e.g. 2026-11-28).",
        },
      },
      required: ["date"],
    },
  },
  {
    name: "bookAppointment",
    description:
      "Book a new appointment for a customer once customerName, customerPhone, serviceName, and dateTime are all confirmed.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        customerName: {
          type: Type.STRING,
          description: "Full name of the customer booking the appointment.",
        },
        customerPhone: {
          type: Type.STRING,
          description: "Customer contact phone number.",
        },
        serviceName: {
          type: Type.STRING,
          description:
            "Exact or matching name of one of the business's offered services.",
        },
        dateTime: {
          type: Type.STRING,
          description:
            "Appointment start date and time in ISO 8601 format (e.g. 2026-11-28T10:30:00Z or 2026-11-28T10:30:00).",
        },
      },
      required: ["customerName", "customerPhone", "serviceName", "dateTime"],
    },
  },
];

const JS_DAY_TO_KEY: DayKey[] = [
  "sunday",
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
];

function parseTimeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

function formatMinutesToHHMM(totalMinutes: number): string {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

function parseDateOnly(dateStr: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return null;
  }
  const parsed = new Date(`${dateStr}T00:00:00.000Z`);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export async function checkAvailableSlots(
  context: ToolExecutionContext,
  args: Record<string, unknown>
) {
  const dateStr = typeof args.date === "string" ? args.date.trim() : "";
  const dayStart = parseDateOnly(dateStr);

  if (!dayStart) {
    return {
      success: false,
      error: "Invalid date format. Please provide date in YYYY-MM-DD format.",
    };
  }

  const dayKey = JS_DAY_TO_KEY[dayStart.getUTCDay()];
  const daySchedule = context.workingHours?.[dayKey];

  if (context.workingHours && (!daySchedule || !daySchedule.enabled)) {
    return {
      success: true,
      date: dateStr,
      dayOfWeek: dayKey,
      isOpen: false,
      availableSlots: [],
      message: `The business is closed on ${dayKey}.`,
    };
  }

  const openTime = daySchedule?.open ?? "09:00";
  const closeTime = daySchedule?.close ?? "17:00";
  const openMinutes = parseTimeToMinutes(openTime);
  const closeMinutes = parseTimeToMinutes(closeTime);

  const dayEnd = new Date(`${dateStr}T23:59:59.999Z`);
  const existingAppointments = await prisma.appointment.findMany({
    where: {
      organizationId: context.organizationId,
      date: {
        gte: dayStart,
        lte: dayEnd,
      },
      status: {
        not: "CANCELLED",
      },
    },
    include: {
      service: {
        select: {
          name: true,
          durationMinutes: true,
        },
      },
    },
    orderBy: { date: "asc" },
  });

  const bookedRanges = existingAppointments.map((appt) => {
    const startMin =
      appt.date.getUTCHours() * 60 + appt.date.getUTCMinutes();
    const duration = appt.service?.durationMinutes ?? 30;
    return {
      start: startMin,
      end: startMin + duration,
      serviceName: appt.service?.name ?? "Appointment",
      time: formatMinutesToHHMM(startMin),
    };
  });

  const availableSlots: string[] = [];
  for (let mins = openMinutes; mins + 30 <= closeMinutes; mins += 30) {
    const slotEnd = mins + 30;
    const overlaps = bookedRanges.some(
      (booked) => mins < booked.end && slotEnd > booked.start
    );
    if (!overlaps) {
      availableSlots.push(formatMinutesToHHMM(mins));
    }
  }

  return {
    success: true,
    date: dateStr,
    dayOfWeek: dayKey,
    isOpen: true,
    workingHours: { open: openTime, close: closeTime },
    bookedSlots: bookedRanges.map((b) => ({
      time: b.time,
      serviceName: b.serviceName,
    })),
    availableSlots,
  };
}

function findMatchingService(
  services: OrganizationServiceInfo[],
  serviceName: string
): OrganizationServiceInfo | undefined {
  const normalized = serviceName.trim().toLowerCase();
  if (!normalized) return undefined;

  const exact = services.find((s) => s.name.toLowerCase() === normalized);
  if (exact) return exact;

  const matches = services.filter(
    (s) =>
      s.name.toLowerCase().includes(normalized) ||
      normalized.includes(s.name.toLowerCase())
  );
  return matches.length === 1 ? matches[0] : undefined;
}

export async function bookAppointment(
  context: ToolExecutionContext,
  args: Record<string, unknown>
) {
  const customerName =
    typeof args.customerName === "string" ? args.customerName.trim() : "";
  const customerPhone =
    typeof args.customerPhone === "string" ? args.customerPhone.trim() : "";
  const serviceName =
    typeof args.serviceName === "string" ? args.serviceName.trim() : "";
  const dateTimeRaw =
    typeof args.dateTime === "string" ? args.dateTime.trim() : "";

  if (!customerName || !customerPhone || !serviceName || !dateTimeRaw) {
    return {
      success: false,
      error:
        "customerName, customerPhone, serviceName, and dateTime are all required.",
    };
  }

  const matchedService = findMatchingService(context.services, serviceName);
  if (!matchedService) {
    return {
      success: false,
      error: `Service "${serviceName}" was not found.`,
      availableServices: context.services.map((s) => s.name),
    };
  }

  const normalizedDateTime =
    /(?:Z|[+-]\d{2}:\d{2})$/.test(dateTimeRaw)
      ? dateTimeRaw
      : `${dateTimeRaw}Z`;
  const appointmentDate = new Date(normalizedDateTime);

  if (Number.isNaN(appointmentDate.getTime())) {
    return {
      success: false,
      error: "Invalid dateTime. Please use ISO 8601 format (e.g. 2026-11-28T10:30:00Z).",
    };
  }

  const dateStr = appointmentDate.toISOString().slice(0, 10);
  const dayKey = JS_DAY_TO_KEY[appointmentDate.getUTCDay()];
  const daySchedule = context.workingHours?.[dayKey];

  if (context.workingHours && (!daySchedule || !daySchedule.enabled)) {
    return {
      success: false,
      error: `The business is closed on ${dayKey} (${dateStr}).`,
    };
  }

  const startMinutes =
    appointmentDate.getUTCHours() * 60 + appointmentDate.getUTCMinutes();
  const endMinutes = startMinutes + matchedService.durationMinutes;

  if (daySchedule) {
    const openMin = parseTimeToMinutes(daySchedule.open);
    const closeMin = parseTimeToMinutes(daySchedule.close);
    if (startMinutes < openMin || endMinutes > closeMin) {
      return {
        success: false,
        error: `Requested time is outside working hours (${daySchedule.open}–${daySchedule.close}) on ${dayKey}.`,
      };
    }
  }

  const dayStart = new Date(`${dateStr}T00:00:00.000Z`);
  const dayEnd = new Date(`${dateStr}T23:59:59.999Z`);
  const existingAppointments = await prisma.appointment.findMany({
    where: {
      organizationId: context.organizationId,
      date: {
        gte: dayStart,
        lte: dayEnd,
      },
      status: {
        not: "CANCELLED",
      },
    },
    include: {
      service: {
        select: { durationMinutes: true },
      },
    },
  });

  const hasConflict = existingAppointments.some((existing) => {
    const existingStart = existing.date.getTime();
    const existingEnd =
      existingStart + (existing.service?.durationMinutes ?? 30) * 60_000;
    const requestedStart = appointmentDate.getTime();
    const requestedEnd =
      requestedStart + matchedService.durationMinutes * 60_000;
    return requestedStart < existingEnd && requestedEnd > existingStart;
  });

  if (hasConflict) {
    return {
      success: false,
      error:
        "That time slot overlaps with an existing appointment. Please check available slots and pick another time.",
    };
  }

  const appointment = await prisma.appointment.create({
    data: {
      customerName,
      customerPhone,
      date: appointmentDate,
      status: "CONFIRMED",
      serviceId: matchedService.id,
      organizationId: context.organizationId,
    },
  });

  return {
    success: true,
    appointment: {
      id: appointment.id,
      customerName: appointment.customerName,
      customerPhone: appointment.customerPhone,
      serviceName: matchedService.name,
      durationMinutes: matchedService.durationMinutes,
      price: matchedService.price,
      dateTime: appointment.date.toISOString(),
      status: appointment.status,
    },
  };
}

export async function executeAssistantTool(
  toolName: string,
  args: Record<string, unknown>,
  context: ToolExecutionContext
): Promise<Record<string, unknown>> {
  switch (toolName) {
    case "checkAvailableSlots":
      return checkAvailableSlots(context, args);
    case "bookAppointment":
      return bookAppointment(context, args);
    default:
      return {
        success: false,
        error: `Unknown tool: ${toolName}`,
      };
  }
}
