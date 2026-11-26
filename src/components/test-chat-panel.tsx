"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Bot, Loader2, RotateCcw, Send, Wrench } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  usedTools?: string[];
}

export function TestChatPanel({
  organizationId,
  organizationName,
  welcomeMessage,
  widgetColor,
}: {
  organizationId: string;
  organizationName: string;
  welcomeMessage: string;
  widgetColor: string;
}) {
  const router = useRouter();
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: "welcome",
      role: "assistant",
      content: welcomeMessage,
    },
  ]);
  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isSending]);

  function handleReset() {
    setMessages([
      {
        id: "welcome",
        role: "assistant",
        content: welcomeMessage,
      },
    ]);
    setError(null);
  }

  async function sendMessage(text: string) {
    const trimmed = text.trim();
    if (!trimmed || isSending) return;

    setError(null);
    const userMessage: ChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content: trimmed,
    };

    const nextMessages = [...messages, userMessage];
    setMessages(nextMessages);
    setInput("");
    setIsSending(true);

    try {
      const apiMessages = nextMessages
        .filter((m) => m.id !== "welcome")
        .map((m) => ({
          role: m.role,
          content: m.content,
        }));

      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          organizationId,
          messages: apiMessages,
        }),
      });

      const data = (await response.json()) as {
        reply?: string;
        usedTools?: string[];
        appointmentCreated?: boolean;
        error?: string;
      };

      if (!response.ok) {
        setError(data.error ?? "Failed to get a response from the assistant.");
        return;
      }

      const assistantMessage: ChatMessage = {
        id: crypto.randomUUID(),
        role: "assistant",
        content: data.reply ?? "",
        usedTools: data.usedTools,
      };

      setMessages((prev) => [...prev, assistantMessage]);

      if (data.appointmentCreated) {
        router.refresh();
      }
    } catch {
      setError("Network error while contacting the AI assistant.");
    } finally {
      setIsSending(false);
    }
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void sendMessage(input);
  }

  return (
    <Card className="flex h-[620px] flex-col">
      <CardHeader className="flex flex-row items-start justify-between gap-2 border-b pb-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span
              className="inline-flex size-7 items-center justify-center rounded-full text-white"
              style={{ backgroundColor: widgetColor }}
            >
              <Bot className="size-4" />
            </span>
            <CardTitle>Test Your AI Assistant</CardTitle>
          </div>
          <CardDescription>
            Simulate customer questions and appointment bookings for{" "}
            {organizationName}.
          </CardDescription>
        </div>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={handleReset}
          disabled={isSending}
        >
          <RotateCcw className="mr-1.5 size-3.5" />
          Reset
        </Button>
      </CardHeader>

      <CardContent className="flex min-h-0 flex-1 flex-col gap-3 pt-4">
        <div
          ref={scrollRef}
          className="flex-1 space-y-3 overflow-y-auto rounded-lg border bg-muted/20 p-4"
        >
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${
                msg.role === "user" ? "items-end" : "items-start"
              }`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
                  msg.role === "user"
                    ? "bg-primary text-primary-foreground"
                    : "border bg-background text-foreground"
                }`}
              >
                {msg.content}
              </div>

              {msg.usedTools && msg.usedTools.length > 0 && (
                <div className="mt-1 flex flex-wrap gap-1">
                  {msg.usedTools.map((tool) => (
                    <Badge
                      key={tool}
                      variant="outline"
                      className="gap-1 text-[11px] font-normal text-muted-foreground"
                    >
                      <Wrench className="size-2.5" />
                      {tool}
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          ))}

          {isSending && (
            <div className="flex items-start">
              <div className="inline-flex items-center gap-2 rounded-2xl border bg-background px-3.5 py-2.5 text-sm text-muted-foreground">
                <Loader2 className="size-3.5 animate-spin" />
                Thinking...
              </div>
            </div>
          )}
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive"
          >
            {error}
          </div>
        )}

        <div className="flex flex-wrap gap-1.5">
          {[
            "What services and prices do you offer?",
            "What slots are available tomorrow?",
            "I want to book an appointment.",
          ].map((prompt) => (
            <button
              key={prompt}
              type="button"
              disabled={isSending}
              onClick={() => void sendMessage(prompt)}
              className="rounded-full border bg-background px-2.5 py-1 text-xs text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-50"
            >
              {prompt}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="flex items-center gap-2">
          <Input
            placeholder="Ask a question or request a booking..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={isSending}
          />
          <Button
            type="submit"
            size="icon"
            aria-label="Send message"
            disabled={isSending || !input.trim()}
          >
            {isSending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Send className="size-4" />
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
