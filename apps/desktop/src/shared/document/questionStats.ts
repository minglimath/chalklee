/** Counts the questions actually stored in a ChalkLee document, and whether they carry answers/analyses. */

export interface ChalkLeeQuestionStats {
  total: number;
  withAnswer: number;
  withAnalysis: number;
  withoutAnswer: number;
  withoutAnalysis: number;
}

type StatsNode = {
  type?: unknown;
  text?: unknown;
  content?: unknown;
};

const CONTENT_ONLY_NODES = new Set([
  "mathInline", "blockMath", "image", "imageInline", "blank", "answerLines", "graphic", "table", "hardBreak"
]);

/** A region printed only by an empty placeholder does not count as written content. */
function hasContent(node: unknown): boolean {
  if (!node || typeof node !== "object") return false;
  const value = node as StatsNode;
  if (typeof value.text === "string" && value.text.trim()) return true;
  const children = Array.isArray(value.content) ? value.content : [];
  if (!children.length && typeof value.type === "string" && CONTENT_ONLY_NODES.has(value.type)) return value.type !== "hardBreak";
  return children.some(hasContent);
}

function hasRegion(question: StatsNode, type: string): boolean {
  return Array.isArray(question.content) && question.content.some(child =>
    !!child && typeof child === "object" && (child as StatsNode).type === type && hasContent(child));
}

export function chalkLeeQuestionStats(root: unknown): ChalkLeeQuestionStats {
  const stats: ChalkLeeQuestionStats = { total: 0, withAnswer: 0, withAnalysis: 0, withoutAnswer: 0, withoutAnalysis: 0 };
  const visit = (node: unknown) => {
    if (!node || typeof node !== "object") return;
    const value = node as StatsNode;
    if (value.type === "question") {
      stats.total++;
      const answer = hasRegion(value, "questionAnswer"), analysis = hasRegion(value, "questionAnalysis");
      if (answer) stats.withAnswer++; else stats.withoutAnswer++;
      if (analysis) stats.withAnalysis++; else stats.withoutAnalysis++;
    }
    if (Array.isArray(value.content)) value.content.forEach(visit);
  };
  visit(root);
  return stats;
}
