"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { BookOpen, Loader2, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";

export interface KnowledgeEntryItem {
  id: string;
  content: string;
}

export function KnowledgeManager({
  initialEntries,
}: {
  initialEntries: KnowledgeEntryItem[];
}) {
  const router = useRouter();
  const [entries, setEntries] = useState<KnowledgeEntryItem[]>(initialEntries);
  const [content, setContent] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  async function handleAddKnowledge(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSuccessMessage(null);

    const trimmed = content.trim();
    if (trimmed.length < 10) {
      setError("Please enter at least 10 characters of business knowledge.");
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch("/api/knowledge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: trimmed }),
      });

      const data = (await response.json()) as {
        error?: string;
        insertedCount?: number;
        entries?: KnowledgeEntryItem[];
      };

      if (!response.ok) {
        setError(data.error ?? "Failed to save knowledge entries.");
        return;
      }

      if (data.entries && data.entries.length > 0) {
        setEntries((prev) => [...data.entries!, ...prev]);
      }

      setContent("");
      setSuccessMessage(
        `Embedded and saved ${data.insertedCount ?? 0} knowledge chunk${
          data.insertedCount === 1 ? "" : "s"
        } using Gemini text-embedding-004.`
      );
      router.refresh();
    } catch {
      setError("Network error while saving knowledge. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleDelete(id: string) {
    setError(null);
    setSuccessMessage(null);
    setDeletingId(id);

    try {
      const response = await fetch(`/api/knowledge/${id}`, {
        method: "DELETE",
      });

      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(data.error ?? "Failed to delete entry.");
        return;
      }

      setEntries((prev) => prev.filter((entry) => entry.id !== id));
      router.refresh();
    } catch {
      setError("Network error while deleting entry.");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1.05fr_1fr]">
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Plus className="size-5 text-primary" />
            <CardTitle>Add Business Knowledge</CardTitle>
          </div>
          <CardDescription>
            Paste FAQs, cancellation policies, parking/location info, or
            preparation instructions. Long text is automatically split into
            chunks and embedded with Gemini.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleAddKnowledge} className="space-y-4">
            {error && (
              <div
                role="alert"
                className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
              >
                {error}
              </div>
            )}

            {successMessage && (
              <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-700 dark:text-emerald-300">
                {successMessage}
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="knowledge-content">
                FAQs, Policies &amp; Business Details
              </Label>
              <Textarea
                id="knowledge-content"
                rows={10}
                placeholder={`Example:\nCancellation Policy: Please cancel or reschedule at least 24 hours before your appointment.\n\nLocation & Parking: We are located at 120 Main St, Suite 200. Free 2-hour street parking is available in front of the building.`}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                required
              />
            </div>

            <Button type="submit" disabled={isSubmitting} className="w-full">
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 size-4 animate-spin" />
                  Generating Embeddings &amp; Saving...
                </>
              ) : (
                "Embed & Save to Knowledge Base"
              )}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <BookOpen className="size-5 text-primary" />
              <CardTitle>Indexed Knowledge Chunks</CardTitle>
            </div>
            <CardDescription>
              Stored in Supabase pgvector and retrieved via cosine similarity.
            </CardDescription>
          </div>
          <Badge variant="secondary">{entries.length} chunks</Badge>
        </CardHeader>
        <CardContent>
          {entries.length === 0 ? (
            <div className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
              No knowledge entries yet. Add your FAQs or business policies on
              the left so your AI assistant can answer customer questions
              accurately.
            </div>
          ) : (
            <div className="max-h-[540px] space-y-3 overflow-y-auto pr-1">
              {entries.map((entry) => (
                <div
                  key={entry.id}
                  className="flex items-start justify-between gap-3 rounded-lg border bg-muted/20 p-3.5 text-sm"
                >
                  <p className="whitespace-pre-wrap leading-relaxed text-foreground">
                    {entry.content}
                  </p>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label="Delete knowledge chunk"
                    disabled={deletingId === entry.id}
                    onClick={() => handleDelete(entry.id)}
                    className="shrink-0 text-muted-foreground hover:text-destructive"
                  >
                    {deletingId === entry.id ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <Trash2 className="size-4" />
                    )}
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
