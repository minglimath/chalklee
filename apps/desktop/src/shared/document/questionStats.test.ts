import { describe, expect, it } from "vitest";
import { chalkLeeQuestionStats } from "./questionStats";

const stem = { type: "questionStem", content: [{ type: "paragraph", content: [{ type: "text", text: "题干" }] }] };
const answer = { type: "questionAnswer", content: [{ type: "paragraph", content: [{ type: "text", text: "B" }] }] };
const analysis = { type: "questionAnalysis", content: [{ type: "paragraph", content: [{ type: "text", text: "解析" }] }] };
const question = (...regions: unknown[]) => ({ type: "question", content: [stem, ...regions] });

describe("chalkLeeQuestionStats", () => {
  it("counts written answers and analyses, and leaves placeholders uncounted", () => {
    const stats = chalkLeeQuestionStats({
      type: "doc",
      content: [
        question(answer, analysis),
        question(analysis),
        question(answer),
        question({ type: "questionAnswer", content: [{ type: "paragraph", content: [] }] })
      ]
    });
    expect(stats).toEqual({ total: 4, withAnswer: 2, withAnalysis: 2, withoutAnswer: 2, withoutAnalysis: 2 });
  });

  it("counts subquestions inside a question group", () => {
    const stats = chalkLeeQuestionStats({
      type: "doc",
      content: [{ type: "questionGroup", content: [{ type: "subQuestionList", content: [question(answer), question()] }] }]
    });
    expect(stats.total).toBe(2);
    expect(stats.withAnswer).toBe(1);
    expect(stats.withoutAnswer).toBe(1);
  });

  it("counts non-text regions such as formulas as written content", () => {
    const stats = chalkLeeQuestionStats({ type: "doc", content: [question({ type: "questionAnswer", content: [{ type: "blockMath", attrs: { latex: "x>3" } }] })] });
    expect(stats.withAnswer).toBe(1);
  });
});
