/**
 * Splits a business knowledge document into retrieval-friendly text chunks.
 * Preserves paragraph boundaries where possible and applies overlap when long
 * sections must be split further.
 */
export function splitIntoChunks(
  text: string,
  maxChars = 700,
  overlap = 100
): string[] {
  const normalized = text.replace(/\r\n/g, "\n").trim();
  if (!normalized) {
    return [];
  }

  const paragraphs = normalized
    .split(/\n\s*\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  const chunks: string[] = [];
  let current = "";

  const pushCurrent = () => {
    if (current.trim()) {
      chunks.push(current.trim());
      current = "";
    }
  };

  for (const paragraph of paragraphs) {
    if (paragraph.length > maxChars) {
      pushCurrent();
      const subChunks = splitLongParagraph(paragraph, maxChars, overlap);
      chunks.push(...subChunks);
      continue;
    }

    if (!current) {
      current = paragraph;
    } else if (current.length + 2 + paragraph.length <= maxChars) {
      current = `${current}\n\n${paragraph}`;
    } else {
      pushCurrent();
      current = paragraph;
    }
  }

  pushCurrent();
  return chunks;
}

function splitLongParagraph(
  paragraph: string,
  maxChars: number,
  overlap: number
): string[] {
  const sentences = paragraph
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  if (sentences.length <= 1) {
    return sliceWithOverlap(paragraph, maxChars, overlap);
  }

  const parts: string[] = [];
  let buffer = "";

  for (const sentence of sentences) {
    if (sentence.length > maxChars) {
      if (buffer) {
        parts.push(buffer);
        buffer = "";
      }
      parts.push(...sliceWithOverlap(sentence, maxChars, overlap));
      continue;
    }

    if (!buffer) {
      buffer = sentence;
    } else if (buffer.length + 1 + sentence.length <= maxChars) {
      buffer = `${buffer} ${sentence}`;
    } else {
      parts.push(buffer);
      buffer = sentence;
    }
  }

  if (buffer) {
    parts.push(buffer);
  }

  return parts;
}

function sliceWithOverlap(
  text: string,
  maxChars: number,
  overlap: number
): string[] {
  const slices: string[] = [];
  const step = Math.max(1, maxChars - overlap);

  for (let start = 0; start < text.length; start += step) {
    const end = Math.min(start + maxChars, text.length);
    const slice = text.slice(start, end).trim();
    if (slice) {
      slices.push(slice);
    }
    if (end >= text.length) {
      break;
    }
  }

  return slices;
}
