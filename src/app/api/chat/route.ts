import type { Content } from "@google/genai";
import { prisma } from "@/lib/prisma";
import { corsOptionsResponse, withCorsJson } from "@/lib/cors";
import {
  embedQuery,
  getGeminiClient,
  toPgVectorLiteral,
} from "@/lib/gemini";
import {
  ASSISTANT_TOOL_DECLARATIONS,
  executeAssistantTool,
} from "@/lib/assistant-tools";
import type { WorkingHours } from "@/lib/validators/onboarding";

interface ChatMessageInput {
  role: "user" | "assistant" | "model";
  content: string;
}

interface RetrievedChunk {
  id: string;
  content: string;
  similarity: number;
}

async function retrieveTopKnowledgeChunks(
  organizationId: string,
  query: string
): Promise<RetrievedChunk[]> {
  try {
    const queryEmbedding = await embedQuery(query);
    const vectorLiteral = toPgVectorLiteral(queryEmbedding);

    return await prisma.$queryRaw<RetrievedChunk[]>`
      SELECT
        id,
        content,
        1 - (embedding <=> ${vectorLiteral}::vector) AS similarity
      FROM "KnowledgeBase"
      WHERE "organizationId" = ${organizationId}
        AND embedding IS NOT NULL
      ORDER BY embedding <=> ${vectorLiteral}::vector
      LIMIT 3
    `;
  } catch (error) {
    console.warn("Knowledge base retrieval skipped:", error);
    return [];
  }
}

function buildSystemInstruction(params: {
  organizationName: string;
  category: string;
  welcomeMessage: string;
  workingHours: WorkingHours | null;
  services: Array<{
    name: string;
    description: string | null;
    durationMinutes: number;
    price: number;
  }>;
  knowledgeChunks: RetrievedChunk[];
}): string {
  const servicesSummary =
    params.services.length > 0
      ? params.services
          .map(
            (s) =>
              `- ${s.name}: ${s.durationMinutes} min, $${s.price.toFixed(2)}${
                s.description ? ` (${s.description})` : ""
              }`
          )
          .join("\n")
      : "No services configured.";

  const workingHoursSummary = params.workingHours
    ? JSON.stringify(params.workingHours, null, 2)
    : "Not specified";

  const knowledgeSummary =
    params.knowledgeChunks.length > 0
      ? params.knowledgeChunks
          .map((chunk, i) => `[${i + 1}] ${chunk.content}`)
          .join("\n\n")
      : "No additional knowledge base documents found.";

  return `You are the friendly, accurate AI business assistant for "${params.organizationName}" (Category: ${params.category}).
Current UTC Date/Time: ${new Date().toISOString()}

Welcome greeting for this business: "${params.welcomeMessage}"

Available Services:
${servicesSummary}

Working Hours (24-hour HH:MM format):
${workingHoursSummary}

Relevant Business Knowledge (top matching excerpts):
${knowledgeSummary}

Instructions:
1. Answer customer questions politely and concisely using the business details, services, working hours, and knowledge excerpts above. Do not invent policies, prices, or services that are not listed.
2. When a customer asks about appointment availability for a day, call the \`checkAvailableSlots\` tool with the date in YYYY-MM-DD format.
3. When a customer wants to book an appointment, ensure you have their full name (customerName), phone number (customerPhone), chosen service (serviceName), and preferred date/time before calling \`bookAppointment\`. If any detail is missing, ask the customer for it first.
4. Once \`bookAppointment\` succeeds, give a clear, warm confirmation with the service, date/time, and customer details.`;
}

export function OPTIONS() {
  return corsOptionsResponse();
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      organizationId?: unknown;
      messages?: unknown;
    };

    const organizationId =
      typeof body.organizationId === "string" ? body.organizationId.trim() : "";
    if (!organizationId) {
      return withCorsJson(
        { error: "organizationId is required." },
        { status: 400 }
      );
    }

    if (!Array.isArray(body.messages) || body.messages.length === 0) {
      return withCorsJson(
        { error: "messages must be a non-empty array." },
        { status: 400 }
      );
    }

    const messages: ChatMessageInput[] = body.messages
      .filter(
        (m): m is ChatMessageInput =>
          Boolean(m) &&
          typeof m === "object" &&
          typeof (m as ChatMessageInput).content === "string" &&
          ((m as ChatMessageInput).role === "user" ||
            (m as ChatMessageInput).role === "assistant" ||
            (m as ChatMessageInput).role === "model")
      )
      .map((m) => ({
        role: m.role,
        content: m.content.trim(),
      }))
      .filter((m) => m.content.length > 0);

    if (messages.length === 0) {
      return withCorsJson(
        { error: "At least one non-empty message is required." },
        { status: 400 }
      );
    }

    const organization = await prisma.organization.findUnique({
      where: { id: organizationId },
      include: {
        services: {
          orderBy: { name: "asc" },
        },
      },
    });

    if (!organization) {
      return withCorsJson(
        { error: "Organization not found." },
        { status: 404 }
      );
    }

    const latestUserMessage =
      [...messages].reverse().find((m) => m.role === "user")?.content ??
      messages[messages.length - 1].content;

    const knowledgeChunks = await retrieveTopKnowledgeChunks(
      organization.id,
      latestUserMessage
    );

    const services = organization.services.map((s) => ({
      id: s.id,
      name: s.name,
      description: s.description,
      durationMinutes: s.durationMinutes,
      price: Number(s.price),
    }));

    const workingHours = organization.workingHours as WorkingHours | null;

    const systemInstruction = buildSystemInstruction({
      organizationName: organization.name,
      category: organization.category,
      welcomeMessage: organization.welcomeMessage,
      workingHours,
      services,
      knowledgeChunks,
    });

    const contents: Content[] = messages.map((msg) => ({
      role: msg.role === "user" ? "user" : "model",
      parts: [{ text: msg.content }],
    }));

    const ai = getGeminiClient();
    const usedTools: string[] = [];
    let appointmentCreated = false;

    const toolContext = {
      organizationId: organization.id,
      workingHours,
      services,
    };

    let response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents,
      config: {
        systemInstruction,
        tools: [{ functionDeclarations: ASSISTANT_TOOL_DECLARATIONS }],
      },
    });

    for (let step = 0; step < 5; step++) {
      const functionCalls = response.functionCalls;
      if (!functionCalls || functionCalls.length === 0) {
        break;
      }

      const candidateContent = response.candidates?.[0]?.content;
      if (candidateContent) {
        contents.push(candidateContent);
      }

      const functionResponseParts = [];
      for (const call of functionCalls) {
        const toolName = call.name ?? "";
        usedTools.push(toolName);

        const toolResult = await executeAssistantTool(
          toolName,
          call.args ?? {},
          toolContext
        );

        if (toolName === "bookAppointment" && toolResult.success === true) {
          appointmentCreated = true;
        }

        functionResponseParts.push({
          functionResponse: {
            id: call.id,
            name: toolName,
            response: toolResult,
          },
        });
      }

      contents.push({
        role: "user",
        parts: functionResponseParts,
      });

      response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents,
        config: {
          systemInstruction,
          tools: [{ functionDeclarations: ASSISTANT_TOOL_DECLARATIONS }],
        },
      });
    }

    const reply =
      response.text?.trim() ||
      "I'm sorry, I couldn't generate a response right now. Please try again.";

    return withCorsJson({
      reply,
      usedTools: Array.from(new Set(usedTools)),
      appointmentCreated,
    });
  } catch (error) {
    console.error("Chat API error:", error);
    return withCorsJson(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to process chat request.",
      },
      { status: 500 }
    );
  }
}
