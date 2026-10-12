import {
  CreateMaterialBody,
  CreateMaterialResponse,
  DeleteMaterialParams,
  DeleteMaterialResponse,
  GenerateQuizBody,
  GenerateQuizParams,
  GenerateQuizResponse,
  GetDashboardResponse,
  GetMaterialParams,
  GetMaterialResponse,
  GetQuizParams,
  GetQuizResponse,
  ListMaterialQuizzesParams,
  ListMaterialQuizzesResponse,
  ListMaterialsResponse,
  SubmitQuizBody,
  SubmitQuizParams,
  SubmitQuizResponse,
} from "@workspace/api-zod";
import {
  db,
  quizzesTable,
  studyMaterialsTable,
  usageTable,
  type QuizQuestionData,
} from "@workspace/db";
import { and, count, desc, eq, inArray } from "drizzle-orm";
import { Router, type IRouter, type Request, type Response } from "express";
import multer from "multer";
// pdf-parse v1 is intentionally used here because it works in the server
// runtime without browser canvas globals. Import its library entrypoint so
// the package's test harness is not executed during server startup.
// @ts-expect-error pdf-parse v1 ships without TypeScript declarations.
import pdfParse from "pdf-parse/lib/pdf-parse.js";
import { getQuizAiProvider, QuizProviderError } from "../lib/quiz-ai";

const router: IRouter = Router();
const DAILY_LIMIT = Number(process.env.STUDYFORGE_DAILY_QUIZ_LIMIT ?? "3");
const MAX_PDF_BYTES = 8 * 1024 * 1024;
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_PDF_BYTES },
});

function requireUser(req: Request, res: Response): string | null {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Please log in to continue." });
    return null;
  }
  return req.user.id;
}

function dateKey() {
  return new Date().toISOString().slice(0, 10);
}

function publicQuestions(questions: QuizQuestionData[]) {
  return questions.map(({ id, question, options }) => ({ id, question, options }));
}

function materialResponse(
  material: typeof studyMaterialsTable.$inferSelect,
  quizCount: number,
) {
  return {
    id: material.id,
    title: material.title,
    textLength: material.extractedText.length,
    createdAt: material.createdAt.toISOString(),
    quizCount,
  };
}

async function quizSummaries(userId: string, materialId?: number) {
  const rows = await db
    .select()
    .from(quizzesTable)
    .where(
      materialId === undefined
        ? eq(quizzesTable.userId, userId)
        : and(eq(quizzesTable.userId, userId), eq(quizzesTable.materialId, materialId)),
    )
    .orderBy(desc(quizzesTable.createdAt));

  return rows.map((quiz) => ({
    id: quiz.id,
    materialId: quiz.materialId,
    createdAt: quiz.createdAt.toISOString(),
    score: quiz.score,
    questionCount: quiz.questions.length,
  }));
}

async function findMaterial(userId: string, materialId: number) {
  const [material] = await db
    .select()
    .from(studyMaterialsTable)
    .where(and(eq(studyMaterialsTable.id, materialId), eq(studyMaterialsTable.userId, userId)));
  return material;
}

async function findQuiz(userId: string, quizId: number) {
  const [quiz] = await db
    .select()
    .from(quizzesTable)
    .where(and(eq(quizzesTable.id, quizId), eq(quizzesTable.userId, userId)));
  return quiz;
}

async function getUsage(userId: string) {
  const [row] = await db
    .select()
    .from(usageTable)
    .where(and(eq(usageTable.userId, userId), eq(usageTable.usageDate, dateKey())));
  const used = row?.quizGenerations ?? 0;
  return { used, limit: DAILY_LIMIT, remaining: Math.max(0, DAILY_LIMIT - used) };
}

router.get("/dashboard", async (req, res) => {
  const userId = requireUser(req, res);
  if (!userId) return;

  const [materials, recentQuizzes, usage] = await Promise.all([
    db
      .select()
      .from(studyMaterialsTable)
      .where(eq(studyMaterialsTable.userId, userId))
      .orderBy(desc(studyMaterialsTable.createdAt)),
    quizSummaries(userId),
    getUsage(userId),
  ]);

  const materialCounts = await db
    .select({ materialId: quizzesTable.materialId, total: count() })
    .from(quizzesTable)
    .where(eq(quizzesTable.userId, userId))
    .groupBy(quizzesTable.materialId);
  const countMap = new Map(materialCounts.map((item) => [item.materialId, Number(item.total)]));
  const materialCards = materials.map((material) => materialResponse(material, countMap.get(material.id) ?? 0));
  const completed = recentQuizzes.filter((quiz) => quiz.score !== null);
  const validCompleted = completed.filter(
    (quiz) =>
      quiz.questionCount > 0 &&
      quiz.score !== null &&
      quiz.score >= 0 &&
      quiz.score <= quiz.questionCount,
  );
  const averageScore =
    validCompleted.length === 0
      ? 0
      : Math.round(
          validCompleted.reduce(
            (sum, quiz) => sum + ((quiz.score ?? 0) / quiz.questionCount) * 100,
            0,
          ) / validCompleted.length,
        );

  res.json(
    GetDashboardResponse.parse({
      materials: materialCards,
      recentQuizzes: recentQuizzes.slice(0, 6),
      completedQuizzes: completed.length,
      averageScore,
      usage,
    }),
  );
});

router.get("/materials", async (req, res) => {
  const userId = requireUser(req, res);
  if (!userId) return;
  const materials = await db
    .select()
    .from(studyMaterialsTable)
    .where(eq(studyMaterialsTable.userId, userId))
    .orderBy(desc(studyMaterialsTable.createdAt));
  const counts = await db
    .select({ materialId: quizzesTable.materialId, total: count() })
    .from(quizzesTable)
    .where(eq(quizzesTable.userId, userId))
    .groupBy(quizzesTable.materialId);
  const countMap = new Map(counts.map((item) => [item.materialId, Number(item.total)]));
  res.json(ListMaterialsResponse.parse(materials.map((material) => materialResponse(material, countMap.get(material.id) ?? 0))));
});

router.post("/materials", async (req, res) => {
  const userId = requireUser(req, res);
  if (!userId) return;
  const parsed = CreateMaterialBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Add a title and at least 80 characters of study material." });
    return;
  }
  const [material] = await db
    .insert(studyMaterialsTable)
    .values({ userId, title: parsed.data.title.trim(), extractedText: parsed.data.text.trim() })
    .returning();
  res.status(201).json(CreateMaterialResponse.parse(materialResponse(material, 0)));
});

router.post("/materials/upload", upload.single("file"), async (req, res) => {
  const userId = requireUser(req, res);
  if (!userId) return;
  const title = typeof req.body.title === "string" ? req.body.title.trim() : "";
  if (!title || !req.file || req.file.mimetype !== "application/pdf") {
    res.status(400).json({ error: "Choose a PDF file and give it a title." });
    return;
  }

  let extractedText = "";
  try {
    const result = await pdfParse(req.file.buffer);
    extractedText = result.text.replace(/\s+/g, " ").trim();
  } catch (error) {
    req.log.warn({ errorName: error instanceof Error ? error.name : "PDFError" }, "PDF text extraction failed");
  }

  if (extractedText.length < 80) {
    res.status(400).json({ error: "We could not extract enough text from that PDF. Try pasting your notes instead." });
    return;
  }

  const [material] = await db
    .insert(studyMaterialsTable)
    .values({ userId, title, extractedText: extractedText.slice(0, 50000) })
    .returning();
  res.status(201).json(CreateMaterialResponse.parse(materialResponse(material, 0)));
});

router.get("/materials/:materialId", async (req, res) => {
  const userId = requireUser(req, res);
  if (!userId) return;
  const parsed = GetMaterialParams.safeParse({ materialId: Number(req.params.materialId) });
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid material id." });
    return;
  }
  const material = await findMaterial(userId, parsed.data.materialId);
  if (!material) {
    res.status(404).json({ error: "Study material not found." });
    return;
  }
  const quizzes = await quizSummaries(userId, material.id);
  res.json(
    GetMaterialResponse.parse({
      ...materialResponse(material, quizzes.length),
      text: material.extractedText,
      quizzes,
    }),
  );
});

router.delete("/materials/:materialId", async (req, res) => {
  const userId = requireUser(req, res);
  if (!userId) return;
  const parsed = DeleteMaterialParams.safeParse({ materialId: Number(req.params.materialId) });
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid material id." });
    return;
  }
  const deleted = await db
    .delete(studyMaterialsTable)
    .where(and(eq(studyMaterialsTable.id, parsed.data.materialId), eq(studyMaterialsTable.userId, userId)))
    .returning({ id: studyMaterialsTable.id });
  if (deleted.length === 0) {
    res.status(404).json({ error: "Study material not found." });
    return;
  }
  res.json(DeleteMaterialResponse.parse({ success: true }));
});

router.get("/materials/:materialId/quizzes", async (req, res) => {
  const userId = requireUser(req, res);
  if (!userId) return;
  const parsed = ListMaterialQuizzesParams.safeParse({ materialId: Number(req.params.materialId) });
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid material id." });
    return;
  }
  const material = await findMaterial(userId, parsed.data.materialId);
  if (!material) {
    res.status(404).json({ error: "Study material not found." });
    return;
  }
  res.json(ListMaterialQuizzesResponse.parse(await quizSummaries(userId, material.id)));
});

router.post("/materials/:materialId/quizzes", async (req, res) => {
  const userId = requireUser(req, res);
  if (!userId) return;
  const parsed = GenerateQuizParams.safeParse({ materialId: Number(req.params.materialId) });
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid material id." });
    return;
  }
  const body = GenerateQuizBody.safeParse(req.body ?? {});
  if (!body.success) {
    res.status(400).json({ error: "Choose an integer question count from 10 to 50." });
    return;
  }
  const material = await findMaterial(userId, parsed.data.materialId);
  if (!material) {
    res.status(404).json({ error: "Study material not found." });
    return;
  }
  const usage = await getUsage(userId);
  if (usage.remaining <= 0) {
    res.status(403).json({ error: `You have reached today's limit of ${DAILY_LIMIT} quiz generations.` });
    return;
  }
  let questions: QuizQuestionData[];
  try {
    questions = await getQuizAiProvider().generateQuiz(material.extractedText, body.data.questionCount);
  } catch (error) {
    if (error instanceof QuizProviderError) {
      req.log.warn(
        {
          ...error.diagnostics,
          safeMessage: error.message,
        },
        "Quiz generation provider failed",
      );
      res.status(error.statusCode).json({ error: error.message });
      return;
    }
    req.log.error(
      {
        errorName: error instanceof Error ? error.name : "QuizGenerationError",
      },
      "Quiz generation failed",
    );
    res
      .status(502)
      .json({ error: "Quiz generation failed. Please try again." });
    return;
  }
  const [quiz] = await db
    .insert(quizzesTable)
    .values({ userId, materialId: material.id, questions })
    .returning();
  await db
    .insert(usageTable)
    .values({ userId, usageDate: dateKey(), quizGenerations: 1 })
    .onConflictDoUpdate({
      target: [usageTable.userId, usageTable.usageDate],
      set: { quizGenerations: usage.used + 1 },
    });
  res.status(201).json(
    GenerateQuizResponse.parse({
      id: quiz.id,
      materialId: material.id,
      materialTitle: material.title,
      questions: publicQuestions(questions),
      createdAt: quiz.createdAt.toISOString(),
      score: null,
    }),
  );
});

router.get("/quizzes/:quizId", async (req, res) => {
  const userId = requireUser(req, res);
  if (!userId) return;
  const parsed = GetQuizParams.safeParse({ quizId: Number(req.params.quizId) });
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid quiz id." });
    return;
  }
  const quiz = await findQuiz(userId, parsed.data.quizId);
  if (!quiz) {
    res.status(404).json({ error: "Quiz not found." });
    return;
  }
  const [material] = await db
    .select()
    .from(studyMaterialsTable)
    .where(eq(studyMaterialsTable.id, quiz.materialId));
  res.json(
    GetQuizResponse.parse({
      id: quiz.id,
      materialId: quiz.materialId,
      materialTitle: material?.title ?? "Study material",
      questions: publicQuestions(quiz.questions),
      createdAt: quiz.createdAt.toISOString(),
      score: quiz.score,
    }),
  );
});

router.post("/quizzes/:quizId/submit", async (req, res) => {
  const userId = requireUser(req, res);
  if (!userId) return;
  const params = SubmitQuizParams.safeParse({ quizId: Number(req.params.quizId) });
  const body = SubmitQuizBody.safeParse(req.body);
  if (!params.success || !body.success) {
    res.status(400).json({ error: "Submit one answer for each question." });
    return;
  }
  const quiz = await findQuiz(userId, params.data.quizId);
  if (!quiz) {
    res.status(404).json({ error: "Quiz not found." });
    return;
  }
  const answerMap = new Map(body.data.answers.map((answer) => [answer.questionId, answer.answer]));
  if (
    body.data.answers.length !== quiz.questions.length ||
    answerMap.size !== quiz.questions.length ||
    quiz.questions.some((question) => !answerMap.has(question.id))
  ) {
    res.status(400).json({ error: "Submit one answer for each question." });
    return;
  }
  const reviews = quiz.questions.map((question) => {
    const studentAnswer = answerMap.get(question.id)!;
    return {
      questionId: question.id,
      question: question.question,
      options: question.options,
      correctAnswer: question.correctAnswer,
      studentAnswer,
      explanation: question.explanation,
      isCorrect: question.correctAnswer === studentAnswer,
    };
  });
  const correctCount = reviews.filter((review) => review.isCorrect).length;
  await db.update(quizzesTable).set({ score: correctCount }).where(eq(quizzesTable.id, quiz.id));
  const [material] = await db
    .select()
    .from(studyMaterialsTable)
    .where(eq(studyMaterialsTable.id, quiz.materialId));
  res.json(
    SubmitQuizResponse.parse({
      quizId: quiz.id,
      materialId: quiz.materialId,
      materialTitle: material?.title ?? "Study material",
      score: correctCount,
      percentage: Math.round((correctCount / quiz.questions.length) * 100),
      correctCount,
      incorrectCount: quiz.questions.length - correctCount,
      reviews,
    }),
  );
});

export default router;
