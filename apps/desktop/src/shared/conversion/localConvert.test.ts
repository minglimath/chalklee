import { describe, expect, it } from "vitest";
import { convertMarkdownToBlocks, isLocalRuleSourceLabel, localRuleSchemeName, localRuleSourceLabel } from "./localConvert";
import { DEFAULT_SPLIT_RULES, normalizeSplitRules } from "./splitRules";

const lectureRules = normalizeSplitRules({
  ...DEFAULT_SPLIT_RULES,
  questionPrefixes: [
    "^[ \\t]*(?:例题|例|练习|练|习题|辨|拓|拓展|A|B|第)[ \\t]*#[ \\t]*(?:题)?[ \\t]*[.．、:：]?[ \\t]*"
  ],
  nonQuestionPatterns: [
    ...DEFAULT_SPLIT_RULES.nonQuestionPatterns,
    "^[ \\t]*知识点[ \\t]*\\d+[ \\t]*[.．、:：]"
  ]
});

describe("local Markdown conversion", () => {
  it("cuts custom lecture markers and keeps 【解答】 as analysis", () => {
    const markdown = [
      "# 第3讲｜不等式",
      "知识点1. 常见词语与符号的对应。",
      "辨1 判断：\"'a$ 不小于 3'可以写成 $a>3$\"。",
      "【解答】错。大小于等于。",
      "例1 用不等式表示：$x$ 的 2 倍与 3 的差不大于 5。",
      "练1 解不等式 $-3x<9$。",
      "A1 用不等式表示：$x$ 的 3 倍与 2 的差小于 4。"
    ].join("\n");
    const result = convertMarkdownToBlocks(markdown, lectureRules);
    expect(result.title).toBe("第3讲｜不等式");
    const questions = result.blocks.filter(block => block.type === "question") as Array<Extract<typeof result.blocks[number], { type: "question" }>>;
    expect(questions.map(question => question.number)).toEqual(["辨1", "例1", "练1", "A1"]);
    expect(questions[0].analysis).toEqual(["错。大小于等于。"]);
    expect(questions[1].stem.join(" ")).toContain("$x$ 的 2 倍");
    expect(result.blocks.some(block => block.type === "heading" || block.type === "paragraph" && block.text.includes("知识点1"))).toBe(true);
    expect(result.questionCount).toBe(4);
  });

  it("uses configured answer markers and keeps options in their own group", () => {
    const rules = normalizeSplitRules({
      ...lectureRules,
      answerMarkers: ["^[ \\t]*【[ \\t]*答[ \\t]*案[ \\t]*】"],
      analysisMarkers: ["^[ \\t]*(?:解析|解答)[ \\t]*[:：]"]
    });
    const result = convertMarkdownToBlocks([
      "例1 下列说法正确的是（　）",
      "A. $x>3$",
      "B. $x\\leqslant 3$",
      "【答案】B",
      "解析：号方向不变。"
    ].join("\n"), rules);
    const question = result.blocks.find(block => block.type === "question") as Extract<typeof result.blocks[number], { type: "question" }>;
    expect(question.options?.map(option => option.label)).toEqual(["A", "B"]);
    expect(question.answer).toEqual(["B"]);
    expect(question.analysis).toEqual(["号方向不变。"]);
  });

  it("reports when no question was recognized and keeps the source text", () => {
    const result = convertMarkdownToBlocks("# 说明\n随便一段文字。", lectureRules);
    expect(result.questionCount).toBe(0);
    expect(result.warnings.join("")).toContain("没有按当前规则识别到题目");
    expect(result.blocks.some(block => block.type === "paragraph" && block.text.includes("随便一段文字"))).toBe(true);
  });
});

describe("local rule provenance labels", () => {
  it("names the scheme a conversion ran with", () => {
    expect(localRuleSourceLabel("数学试卷")).toBe("本地规则识别 · 数学试卷");
    expect(localRuleSourceLabel("  ")).toBe("本地规则识别");
    expect(localRuleSourceLabel()).toBe("本地规则识别");
  });

  it("recognizes the bare stem and the stem plus a scheme, which the editor styles questions by", () => {
    expect(isLocalRuleSourceLabel("本地规则识别")).toBe(true);
    expect(isLocalRuleSourceLabel("本地规则识别 · 数学试卷")).toBe(true);
    expect(isLocalRuleSourceLabel("本地规则识别2")).toBe(false);
    expect(isLocalRuleSourceLabel("ChalkLee AI")).toBe(false);
    expect(isLocalRuleSourceLabel(undefined)).toBe(false);
  });

  it("reads the scheme name back out of the label", () => {
    expect(localRuleSchemeName("本地规则识别 · 数学试卷")).toBe("数学试卷");
    expect(localRuleSchemeName("本地规则识别")).toBeUndefined();
    expect(localRuleSchemeName("本地规则识别 · ")).toBeUndefined();
    expect(localRuleSchemeName("ChalkLee AI")).toBeUndefined();
  });

  it("round-trips every label it writes", () => {
    for (const name of ["通用讲义", "数学试卷", "英语试卷", "小学口算"]) {
      const label = localRuleSourceLabel(name);
      expect(isLocalRuleSourceLabel(label)).toBe(true);
      expect(localRuleSchemeName(label)).toBe(name);
    }
  });
});
