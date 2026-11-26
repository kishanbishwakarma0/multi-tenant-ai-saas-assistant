# NexusAI — Multi-Tenant B2B AI Support & Booking SaaS

A production-ready, multi-tenant B2B SaaS platform that allows local businesses (clinics, salons, coaching centers, retail stores) to deploy a custom, white-label AI chatbot on their website using a single-line `<script>` tag. 

Powered by **Retrieval-Augmented Generation (RAG)** and **Gemini Function Calling**, the assistant answers customer queries strictly from the business's uploaded knowledge base and books real-time appointments directly into the database.

---

## System Architecture

```mermaid
graph TD
    A[External Business Website] -->|Embeds script tag| B[White-Label Chat Widget]
    B -->|POST /api/chat| C[Next.js API Backend]
    
    subgraph Multi-Tenant SaaS Core
        C -->|1. Vector Similarity Search| D[(Supabase PostgreSQL + pgvector)]
        C -->|2. Fetch Services & Hours| D
        C -->|3. Context + Tools Prompt| E[Google Gemini 2.5 Flash]
        E -->|4. Tool Call: checkSlots / bookAppointment| C
        C -->|5. Write Booking Record| D
    end

    F[Business Owner] -->|Clerk Auth| G[Admin Dashboard]
    G -->|Upload FAQs / Policies| H[Gemini Embeddings API]
    H -->|Store 768-dim Vectors| D
    G -->|Customize Color & Welcome Msg| D
```

---

## Key Features

*   **Multi-Tenant Architecture:** Strict tenant data isolation across organizations, services, knowledge chunks, and appointments.
*   **Custom RAG Knowledge Base:** Business owners upload FAQs and policies which are chunked, embedded via Gemini (`text-embedding-004`), and stored in Supabase `pgvector` for cosine-similarity retrieval.
*   **Autonomous Tool Calling:** AI dynamically checks live slot availability and writes confirmed bookings into PostgreSQL without human intervention.
*   **Embeddable White-Label Widget:** CORS-enabled, lightweight vanilla JS bundle (`widget.js`) customizable by brand color and welcome message.
*   **Owner Analytics Dashboard:** Real-time overview of booked appointments, service catalog management, and an interactive AI sandbox for testing.

---

## Tech Stack

*   **Framework:** Next.js (App Router), TypeScript, React
*   **Styling & UI:** Tailwind CSS, Shadcn UI
*   **Database & ORM:** PostgreSQL (Supabase), `pgvector`, Prisma ORM v7
*   **AI & Embeddings:** Google Gemini API (`gemini-2.5-flash`, `text-embedding-004`)
*   **Authentication:** Clerk (Multi-tenant route protection)

---

## Local Setup Instructions

### 1. Clone the Repository
```bash
git clone https://github.com
cd multi-tenant-ai-saas-assistant
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Configure Environment Variables
Create a `.env` file in the root directory and add your keys:
```env
DATABASE_URL="your-supabase-transaction-pooler-url"
DIRECT_URL="your-supabase-session-pooler-url"
GEMINI_API_KEY="your-google-ai-studio-api-key"
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY="your-clerk-publishable-key"
CLERK_SECRET_KEY="your-clerk-secret-key"
NEXT_PUBLIC_CLERK_SIGN_IN_URL="/sign-in"
NEXT_PUBLIC_CLERK_SIGN_UP_URL="/sign-up"
```

### 4. Push Database Schema
Ensure `pgvector` is enabled in your Supabase project extensions, then run:
```bash
npx prisma db push --config ./prisma7.config.ts
```

### 5. Run the Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.
