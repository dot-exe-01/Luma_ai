# Luma_ai
Luma AI is a Gemini-API powered study app aimed to help with studying and memorization using spaced repetition and practice tests offered on the website based on uploaded material(s)
# Luma AI

Luma AI is an AI-powered study companion designed to help students learn more effectively. It transforms study materials into interactive learning tools, helping students review concepts, practise what they've learned, and prepare for assessments.


## Features

- **AI-Generated Quizzes:** Generate quizzes from study materials using Google Gemini.
- **Flashcards:** Turn learning materials into flashcard decks for revision.
- **Study Dashboard:** Access your study tools and learning materials in one place.
- **User Accounts:** Register, log in, and manage your study account.
- **Modern Interface:** A responsive interface built with React.

## Tech Stack

| Technology | Purpose |
|---|---|
| React 19 | Frontend |
| Vite | Development server and build tooling |
| Tailwind CSS | Styling |
| Wouter | Frontend routing |
| React Query | Data fetching and state management |
| Express 5 | Backend API |
| PostgreSQL | Database |
| Drizzle ORM | Database management |
| Google Gemini | AI-powered study features |

## Project Structure

```text
Luma AI/
├── artifacts/
│   ├── studyforge/       # React frontend
│   └── api-server/       # Express backend
├── lib/
│   ├── db/               # Database schema and configuration
│   └── api-zod/          # API schemas and validation
└── package.json
```

## Getting Started

### Prerequisites

- Node.js
- pnpm
- PostgreSQL
- A Google Gemini API key

### 1. Clone the Repository

```bash
git clone YOUR_REPOSITORY_URL
cd YOUR_REPOSITORY_FOLDER
```

### 2. Install Dependencies

```bash
pnpm install
```

### 3. Configure Environment Variables

Create a `.env` file inside:

```text
artifacts/api-server/
```

Add the following variables:

```env
DATABASE_URL=postgresql://USERNAME:PASSWORD@localhost:5432/luma_ai
GEMINI_API_KEY=YOUR_GEMINI_API_KEY
STUDYFORGE_AI_PROVIDER=gemini
PORT=3000
```

Replace the placeholders with your own local database credentials and API key.

**Never commit your `.env` file or expose API keys publicly.**

### 4. Set Up the Database

Make sure PostgreSQL is running and the database exists.

Then run:

```bash
pnpm --filter @workspace/db push
```

### 5. Build and Start the Backend

```bash
pnpm --filter @workspace/api-server run build
pnpm --filter @workspace/api-server run start
```

### 6. Start the Frontend

In a separate terminal:

```bash
pnpm --filter @workspace/studyforge dev
```

The development frontend is available at:

```text
http://localhost:5173
```

## Development Status

Luma AI is an early-stage project. Features, interfaces, and APIs may change as development continues.

Email verification and additional authentication improvements are planned.

## Security

Please do not report security vulnerabilities through public GitHub issues.

Read [SECURITY.md](SECURITY.md) for information about responsibly reporting security concerns.

## License

No open-source license has been selected yet. All rights are reserved by the project owner. Public availability of this repository does not grant permission to reuse, distribute, or modify its contents.

---

Made with the goal of making studying smarter.
