"use client";

import { useState, useEffect, useRef, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  Code2,
  Copy,
  Loader2,
  MessageSquare,
  Palette,
  Send,
  X,
} from "lucide-react";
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

const PRESET_COLORS = [
  "#0f172a",
  "#2563eb",
  "#7c3aed",
  "#059669",
  "#e11d48",
  "#d97706",
];

interface PreviewMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
}

const emptySubscribe = () => () => {};

export function WidgetSettingsClient({
  organizationId,
  organizationName,
  initialColor,
  initialWelcomeMessage,
}: {
  organizationId: string;
  organizationName: string;
  initialColor: string;
  initialWelcomeMessage: string;
}) {
  const router = useRouter();
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const [widgetColor, setWidgetColor] = useState(initialColor);
  const [welcomeMessage, setWelcomeMessage] = useState(initialWelcomeMessage);
  const origin = useSyncExternalStore(
    emptySubscribe,
    () => window.location.origin,
    () => "https://your-domain.com"
  );

  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [copied, setCopied] = useState(false);

  // Live floating widget preview state
  const [previewOpen, setPreviewOpen] = useState(true);
  const [previewInput, setPreviewInput] = useState("");
  const [previewSending, setPreviewSending] = useState(false);
  const [previewMessages, setPreviewMessages] = useState<PreviewMessage[]>([]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [previewMessages, previewSending, previewOpen]);

  const safeColor = /^#[0-9a-fA-F]{6}$/.test(widgetColor.trim())
    ? widgetColor.trim()
    : "#0f172a";

  const embedSnippet = `<script src="${origin}/widget.js" data-org-id="${organizationId}" async></script>`;

  async function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaveError(null);
    setSaveSuccess(false);

    if (!/^#[0-9a-fA-F]{6}$/.test(widgetColor.trim())) {
      setSaveError("Please enter a valid 6-digit hex color (e.g. #2563eb).");
      return;
    }

    if (welcomeMessage.trim().length < 5) {
      setSaveError("Welcome message must be at least 5 characters.");
      return;
    }

    setIsSaving(true);
    try {
      const response = await fetch("/api/widget", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          widgetColor: widgetColor.trim(),
          welcomeMessage: welcomeMessage.trim(),
        }),
      });

      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setSaveError(data.error ?? "Failed to save widget settings.");
        return;
      }

      setSaveSuccess(true);
      router.refresh();
    } catch {
      setSaveError("Network error while saving widget settings.");
    } finally {
      setIsSaving(false);
    }
  }

  async function handleCopySnippet() {
    try {
      await navigator.clipboard.writeText(embedSnippet);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  async function handlePreviewSend(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = previewInput.trim();
    if (!text || previewSending) return;

    const nextMessages: PreviewMessage[] = [
      ...previewMessages,
      { id: crypto.randomUUID(), role: "user", content: text },
    ];
    setPreviewMessages(nextMessages);
    setPreviewInput("");
    setPreviewSending(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          organizationId,
          messages: nextMessages.map((m) => ({
            role: m.role,
            content: m.content,
          })),
        }),
      });

      const data = (await response.json()) as {
        reply?: string;
        error?: string;
      };

      setPreviewMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          content: response.ok
            ? (data.reply ?? "No reply returned.")
            : (data.error ?? "Unable to reach assistant."),
        },
      ]);
    } catch {
      setPreviewMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          content: "Network error contacting /api/chat.",
        },
      ]);
    } finally {
      setPreviewSending(false);
    }
  }

  return (
    <>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Palette className="size-5 text-primary" />
              <CardTitle>Customize Appearance &amp; Greeting</CardTitle>
            </div>
            <CardDescription>
              Adjust your brand accent color and welcome message. Changes apply
              immediately to the live preview at the bottom-right.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSave} className="space-y-5">
              {saveError && (
                <div
                  role="alert"
                  className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
                >
                  {saveError}
                </div>
              )}

              {saveSuccess && (
                <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-700 dark:text-emerald-300">
                  Widget settings saved!
                </div>
              )}

              <div className="space-y-2.5">
                <Label htmlFor="widget-color-hex">Widget Color</Label>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    aria-label="Pick widget color"
                    value={safeColor}
                    onChange={(e) => {
                      setWidgetColor(e.target.value);
                      setSaveSuccess(false);
                    }}
                    className="h-9 w-12 cursor-pointer rounded-md border bg-background p-1"
                  />
                  <Input
                    id="widget-color-hex"
                    value={widgetColor}
                    onChange={(e) => {
                      setWidgetColor(e.target.value);
                      setSaveSuccess(false);
                    }}
                    placeholder="#0f172a"
                    className="max-w-36 font-mono"
                  />
                </div>
                <div className="flex flex-wrap gap-2 pt-1">
                  {PRESET_COLORS.map((color) => (
                    <button
                      key={color}
                      type="button"
                      aria-label={`Select color ${color}`}
                      onClick={() => {
                        setWidgetColor(color);
                        setSaveSuccess(false);
                      }}
                      className={`size-6 rounded-full border transition-transform hover:scale-110 ${
                        safeColor.toLowerCase() === color.toLowerCase()
                          ? "ring-2 ring-ring ring-offset-2"
                          : ""
                      }`}
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="widget-welcome-message">Welcome Message</Label>
                <Textarea
                  id="widget-welcome-message"
                  rows={4}
                  value={welcomeMessage}
                  onChange={(e) => {
                    setWelcomeMessage(e.target.value);
                    setSaveSuccess(false);
                  }}
                  placeholder="Hello! How can I help you today?"
                  required
                />
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <Button type="submit" disabled={isSaving}>
                  {isSaving ? (
                    <>
                      <Loader2 className="mr-2 size-4 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    "Save Widget Settings"
                  )}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setPreviewOpen((open) => !open)}
                >
                  {previewOpen ? "Minimize Preview" : "Open Live Preview"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Code2 className="size-5 text-primary" />
              <CardTitle>Embed on Your Website</CardTitle>
            </div>
            <CardDescription>
              Paste this single line before the closing{" "}
              <code className="rounded bg-muted px-1 py-0.5 text-xs">
                &lt;/body&gt;
              </code>{" "}
              tag of any HTML, Webflow, WordPress, Shopify, or React site.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-lg border bg-muted/40 p-4">
              <pre className="overflow-x-auto font-mono text-xs leading-relaxed text-foreground">
                <code>{embedSnippet}</code>
              </pre>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-muted-foreground">
                Organization ID:{" "}
                <code className="rounded bg-muted px-1.5 py-0.5 font-mono">
                  {organizationId}
                </code>
              </p>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleCopySnippet}
              >
                {copied ? (
                  <>
                    <Check className="mr-1.5 size-4 text-emerald-600" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Copy className="mr-1.5 size-4" />
                    Copy Embed Code
                  </>
                )}
              </Button>
            </div>

            <div className="rounded-lg border border-dashed p-4 text-xs leading-relaxed text-muted-foreground">
              The widget loads asynchronously in an isolated Shadow DOM container
              at the bottom-right corner of your site, fetches your live
              configuration from{" "}
              <code className="font-mono">/api/widget/{organizationId}</code>,
              and connects visitors directly to your RAG + booking assistant.
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Live Floating Widget Preview (Bottom-Right) */}
      <div className="fixed right-5 bottom-5 z-50 flex flex-col items-end gap-3">
        {previewOpen && (
          <section
            aria-label="Live floating widget preview"
            className="flex h-[460px] w-[min(360px,calc(100vw-2.5rem))] flex-col overflow-hidden rounded-2xl border bg-background shadow-2xl"
          >
            <header
              className="flex items-center justify-between px-4 py-3 text-white"
              style={{ backgroundColor: safeColor }}
            >
              <div>
                <p className="text-sm font-semibold leading-tight">
                  {organizationName}
                </p>
                <p className="text-[11px] opacity-85">
                  Live Preview • AI Assistant
                </p>
              </div>
              <button
                type="button"
                aria-label="Close live widget preview"
                onClick={() => setPreviewOpen(false)}
                className="inline-flex size-7 items-center justify-center rounded-full bg-white/15 text-white transition-colors hover:bg-white/25"
              >
                <X className="size-4" />
              </button>
            </header>

            <div className="flex-1 space-y-2.5 overflow-y-auto bg-muted/30 p-3.5 text-sm">
              <div className="max-w-[85%] rounded-2xl rounded-bl-sm border bg-background px-3.5 py-2.5 text-[13px] leading-relaxed whitespace-pre-wrap">
                {welcomeMessage || "Hello! How can I help you today?"}
              </div>

              {previewMessages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${
                    msg.role === "user" ? "justify-end" : "justify-start"
                  }`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed whitespace-pre-wrap ${
                      msg.role === "user"
                        ? "rounded-br-sm text-white"
                        : "rounded-bl-sm border bg-background text-foreground"
                    }`}
                    style={
                      msg.role === "user"
                        ? { backgroundColor: safeColor }
                        : undefined
                    }
                  >
                    {msg.content}
                  </div>
                </div>
              ))}

              {previewSending && (
                <div className="inline-flex items-center gap-1.5 rounded-2xl rounded-bl-sm border bg-background px-3 py-2 text-xs text-muted-foreground">
                  <Loader2 className="size-3 animate-spin" />
                  Thinking...
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            <form
              onSubmit={handlePreviewSend}
              className="flex items-center gap-2 border-t bg-background p-2.5"
            >
              <Input
                value={previewInput}
                onChange={(e) => setPreviewInput(e.target.value)}
                placeholder="Test the floating widget..."
                disabled={previewSending}
                className="h-9 text-xs"
              />
              <Button
                type="submit"
                size="icon-sm"
                aria-label="Send preview message"
                disabled={previewSending || !previewInput.trim()}
                style={{ backgroundColor: safeColor }}
                className="text-white hover:opacity-90"
              >
                <Send className="size-3.5" />
              </Button>
            </form>
          </section>
        )}

        <button
          type="button"
          aria-label="Toggle live widget preview"
          onClick={() => setPreviewOpen((open) => !open)}
          style={{ backgroundColor: safeColor }}
          className="inline-flex size-14 items-center justify-center rounded-full text-white shadow-xl transition-transform hover:scale-105"
        >
          {previewOpen ? (
            <X className="size-6" />
          ) : (
            <MessageSquare className="size-6" />
          )}
        </button>
      </div>
    </>
  );
}
