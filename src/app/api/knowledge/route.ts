import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth-org";
import { prisma } from "@/lib/prisma";
import { splitIntoChunks } from "@/lib/chunking";
import { embedTexts, toPgVectorLiteral } from "@/lib/gemini";

export async function GET() {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const entries = await prisma.knowledgeBase.findMany({
      where: { organizationId: user.organizationId },
      select: {
        id: true,
        content: true,
        organizationId: true,
      },
      orderBy: { id: "desc" },
    });

    return NextResponse.json({ entries });
  } catch (error) {
    console.error("Error fetching knowledge base:", error);
    return NextResponse.json(
      { error: "Failed to load knowledge base entries." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = (await request.json()) as { content?: unknown };
    const content = typeof body.content === "string" ? body.content.trim() : "";

    if (content.length < 10) {
      return NextResponse.json(
        { error: "Please enter at least 10 characters of knowledge content." },
        { status: 400 }
      );
    }

    const chunks = splitIntoChunks(content);
    if (chunks.length === 0) {
      return NextResponse.json(
        { error: "No valid text chunks could be extracted." },
        { status: 400 }
      );
    }

    const embeddings = await embedTexts(chunks);
    const createdEntries = chunks.map((chunk, index) => ({
      id: crypto.randomUUID(),
      content: chunk,
      vectorLiteral: toPgVectorLiteral(embeddings[index]),
    }));

    await prisma.$transaction(async (tx) => {
      for (const entry of createdEntries) {
        await tx.$executeRaw`
          INSERT INTO "KnowledgeBase" ("id", "content", "embedding", "organizationId")
          VALUES (${entry.id}, ${entry.content}, ${entry.vectorLiteral}::vector, ${user.organizationId})
        `;
      }
    });

    return NextResponse.json(
      {
        insertedCount: createdEntries.length,
        entries: createdEntries.map(({ id, content: chunkContent }) => ({
          id,
          content: chunkContent,
          organizationId: user.organizationId,
        })),
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error saving knowledge base entries:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to embed and store knowledge entries.",
      },
      { status: 500 }
    );
  }
}
