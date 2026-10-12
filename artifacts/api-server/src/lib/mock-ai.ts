import type { QuizQuestionData } from "@workspace/db";

function cleanSentence(value: string) {
  return value
    .replace(/\s+/g, " ")
    .replace(/^[•\-*]\s*/, "")
    .trim()
    .replace(/[.!?]+$/, "");
}

function sentencePool(material: string) {
  const sentences = material
    .split(/(?<=[.!?])\s+|\n+/)
    .map(cleanSentence)
    .filter((sentence) => sentence.length > 25);

  if (sentences.length >= 4) return sentences.slice(0, 18);

  const words = material.split(/\s+/).filter(Boolean);
  const chunks: string[] = [];
  for (let i = 0; i < words.length; i += 12) {
    const chunk = cleanSentence(words.slice(i, i + 12).join(" "));
    if (chunk.length > 20) chunks.push(chunk);
  }
  return [...sentences, ...chunks].slice(0, 18);
}

export interface AiProvider {
  generateQuiz(
    material: string,
    questionCount?: number,
  ): Promise<QuizQuestionData[]>;
}

/**
 * The mock provider deliberately builds every answer from excerpts of the
 * supplied material. This makes the no-cost development path predictable and
 * keeps the eventual provider interface small.
 */
export const mockAiProvider: AiProvider = {
  async generateQuiz(material, questionCount = 10) {
    const source = sentencePool(material);
    const fallback = "the supplied study material";

    return Array.from({ length: questionCount }, (_, index) => {
      const answerText = source[index % Math.max(source.length, 1)] ?? fallback;
      const distractors = [1, 2, 3].map((offset) => {
        const candidate = source[(index + offset) % Math.max(source.length, 1)];
        return candidate && candidate !== answerText
          ? candidate
          : `${fallback} point ${offset}`;
      });
      const correctAnswer = index % 4;
      const options = [...distractors];
      options.splice(correctAnswer, 0, answerText);

      return {
        id: index + 1,
        question:
          index === 0
            ? `Which statement is directly supported by the study material?`
            : `Which of the following is a supported point from the study material?`,
        options,
        correctAnswer,
        explanation: `This answer is supported by the material: “${answerText}.”`,
      };
    });
  },
};
