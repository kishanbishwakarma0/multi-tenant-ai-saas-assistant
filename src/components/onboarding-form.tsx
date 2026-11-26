"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2, Building2, Clock, Sparkles, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import {
  BUSINESS_CATEGORIES,
  DAYS_OF_WEEK,
  DEFAULT_WORKING_HOURS,
  validateOnboardingPayload,
  type BusinessCategory,
  type DayKey,
  type WorkingHours,
} from "@/lib/validators/onboarding";

interface ServiceDraft {
  id: string;
  name: string;
  durationMinutes: string;
  price: string;
}

function createServiceDraft(): ServiceDraft {
  return {
    id: crypto.randomUUID(),
    name: "",
    durationMinutes: "30",
    price: "50",
  };
}

export function OnboardingForm() {
  const router = useRouter();

  const [name, setName] = useState("");
  const [category, setCategory] = useState<BusinessCategory>("Clinic");
  const [welcomeMessage, setWelcomeMessage] = useState(
    "Hello! Welcome to our business. How can I help you book an appointment or answer your questions today?"
  );
  const [workingHours, setWorkingHours] = useState<WorkingHours>(
    DEFAULT_WORKING_HOURS
  );
  const [services, setServices] = useState<ServiceDraft[]>(() => [
    createServiceDraft(),
  ]);

  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  function updateDaySchedule(
    day: DayKey,
    patch: Partial<{ enabled: boolean; open: string; close: string }>
  ) {
    setWorkingHours((prev) => ({
      ...prev,
      [day]: { ...prev[day], ...patch },
    }));
  }

  function updateService(
    id: string,
    field: "name" | "durationMinutes" | "price",
    value: string
  ) {
    setServices((prev) =>
      prev.map((service) =>
        service.id === id ? { ...service, [field]: value } : service
      )
    );
  }

  function addServiceRow() {
    setServices((prev) => [...prev, createServiceDraft()]);
  }

  function removeServiceRow(id: string) {
    setServices((prev) =>
      prev.length > 1 ? prev.filter((service) => service.id !== id) : prev
    );
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const payload = {
      name,
      category,
      workingHours,
      welcomeMessage,
      services: services.map((service) => ({
        name: service.name,
        durationMinutes: Number(service.durationMinutes),
        price: Number(service.price),
      })),
    };

    const validation = validateOnboardingPayload(payload);
    if (!validation.ok) {
      setError(validation.error);
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validation.data),
      });

      const data = (await response.json()) as {
        error?: string;
        redirectTo?: string;
      };

      if (!response.ok) {
        setError(data.error ?? "Something went wrong. Please try again.");
        setIsSubmitting(false);
        return;
      }

      router.push(data.redirectTo ?? "/dashboard");
      router.refresh();
    } catch {
      setError("Network error while saving your business. Please try again.");
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div
          role="alert"
          className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          {error}
        </div>
      )}

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Building2 className="size-5 text-primary" />
            <CardTitle>Business Profile</CardTitle>
          </div>
          <CardDescription>
            Tell us about your business so your AI assistant can represent your
            brand accurately.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="business-name">Business Name</Label>
              <Input
                id="business-name"
                placeholder="e.g. Horizon Wellness Clinic"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="business-category">Business Category</Label>
              <Select
                value={category}
                onValueChange={(value) => {
                  if (value) {
                    setCategory(value as BusinessCategory);
                  }
                }}
              >
                <SelectTrigger id="business-category" className="w-full">
                  <SelectValue placeholder="Select a category" />
                </SelectTrigger>
                <SelectContent>
                  {BUSINESS_CATEGORIES.map((item) => (
                    <SelectItem key={item} value={item}>
                      {item}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="welcome-message">Welcome Message</Label>
            <Textarea
              id="welcome-message"
              rows={3}
              placeholder="Greeting shown to customers when they open your assistant..."
              value={welcomeMessage}
              onChange={(e) => setWelcomeMessage(e.target.value)}
              required
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Clock className="size-5 text-primary" />
            <CardTitle>Working Hours</CardTitle>
          </div>
          <CardDescription>
            Set the days and hours when appointments can be booked.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {DAYS_OF_WEEK.map(({ key, label }, index) => {
            const schedule = workingHours[key];
            return (
              <div key={key}>
                {index > 0 && <Separator className="mb-3" />}
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-3">
                    <Switch
                      id={`day-${key}`}
                      checked={schedule.enabled}
                      onCheckedChange={(checked) =>
                        updateDaySchedule(key, { enabled: checked })
                      }
                    />
                    <Label
                      htmlFor={`day-${key}`}
                      className="w-24 cursor-pointer font-medium"
                    >
                      {label}
                    </Label>
                  </div>

                  {schedule.enabled ? (
                    <div className="flex items-center gap-2">
                      <Input
                        type="time"
                        aria-label={`${label} opening time`}
                        value={schedule.open}
                        onChange={(e) =>
                          updateDaySchedule(key, { open: e.target.value })
                        }
                        className="w-32"
                      />
                      <span className="text-xs text-muted-foreground">to</span>
                      <Input
                        type="time"
                        aria-label={`${label} closing time`}
                        value={schedule.close}
                        onChange={(e) =>
                          updateDaySchedule(key, { close: e.target.value })
                        }
                        className="w-32"
                      />
                    </div>
                  ) : (
                    <span className="text-sm text-muted-foreground">
                      Closed
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Sparkles className="size-5 text-primary" />
              <CardTitle>Initial Services</CardTitle>
            </div>
            <CardDescription>
              Add the services customers can inquire about and book.
            </CardDescription>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={addServiceRow}
          >
            <Plus className="mr-1.5 size-4" />
            Add Service
          </Button>
        </CardHeader>
        <CardContent className="space-y-4">
          {services.map((service, index) => (
            <div
              key={service.id}
              className="grid gap-3 rounded-lg border bg-muted/20 p-4 sm:grid-cols-[1fr_140px_130px_auto] sm:items-end"
            >
              <div className="space-y-1.5">
                <Label htmlFor={`service-name-${service.id}`}>
                  Service Name #{index + 1}
                </Label>
                <Input
                  id={`service-name-${service.id}`}
                  placeholder="e.g. Initial Consultation"
                  value={service.name}
                  onChange={(e) =>
                    updateService(service.id, "name", e.target.value)
                  }
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor={`service-duration-${service.id}`}>
                  Duration (min)
                </Label>
                <Input
                  id={`service-duration-${service.id}`}
                  type="number"
                  min={1}
                  step={1}
                  value={service.durationMinutes}
                  onChange={(e) =>
                    updateService(service.id, "durationMinutes", e.target.value)
                  }
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor={`service-price-${service.id}`}>Price ($)</Label>
                <Input
                  id={`service-price-${service.id}`}
                  type="number"
                  min={0}
                  step="0.01"
                  value={service.price}
                  onChange={(e) =>
                    updateService(service.id, "price", e.target.value)
                  }
                  required
                />
              </div>

              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={`Remove service ${index + 1}`}
                disabled={services.length <= 1}
                onClick={() => removeServiceRow(service.id)}
                className="text-muted-foreground hover:text-destructive"
              >
                <Trash2 className="size-4" />
              </Button>
            </div>
          ))}
        </CardContent>
      </Card>

      <div className="flex items-center justify-end gap-3">
        <Button type="submit" size="lg" disabled={isSubmitting}>
          {isSubmitting ? (
            <>
              <Loader2 className="mr-2 size-4 animate-spin" />
              Creating Workspace...
            </>
          ) : (
            "Complete Setup & Go to Dashboard"
          )}
        </Button>
      </div>
    </form>
  );
}
