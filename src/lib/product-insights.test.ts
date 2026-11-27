import { describe, expect, it } from "vitest";
import { productInsights, type InsightSubmission } from "@/lib/product-insights";

function submission(answers: InsightSubmission["answers"], identity: Partial<InsightSubmission> = {}): InsightSubmission {
  return {
    respondentOrganization: identity.respondentOrganization ?? "RS Contoh",
    respondentName: identity.respondentName ?? "dr. Hendra",
    respondentPosition: identity.respondentPosition ?? "Ka. IGD",
    answers,
  };
}

function rating(code: string, value: number | null, na = false) {
  return { answerText: null, answerNumber: value, answerJson: null, isNa: na, question: { code, options: [] } };
}

function choice(code: string, values: string[], options: { optionText: string; optionValue: string }[] = [], text = false) {
  return {
    answerText: text ? values[0] ?? null : null,
    answerNumber: null,
    answerJson: text ? null : { values },
    isNa: false,
    question: { code, options },
  };
}

const cuffOptions = [
  { optionText: "Adult", optionValue: "adult" },
  { optionText: "Large Adult", optionValue: "large" },
  { optionText: "Child", optionValue: "child" },
  { optionText: "Infant", optionValue: "infant" },
];

describe("productInsights", () => {
  const rows = [
    submission([
      choice("Q-SEE-VIA", ["hands_on"]),
      rating("Q-SPEED", 4.5),
      rating("Q-DISPLAY", 5),
      rating("Q-POWER", null, true),
      choice("Q-CURRENT", ["Omron HBP-1320"], [], true),
      choice("Q-COMPARE", ["lebih_baik"], [], true),
      choice("Q-MODEL", ["mobile", "desk"]),
      choice("Q-CUFF-SIZE", ["adult", "large"], cuffOptions),
      choice("Q-IMPROVE", ["Bluetooth ke SIMRS sering putus"], [], true),
      choice("Q-LIKE", ["Layarnya sangat jelas"], [], true),
      choice("Q-COMMENT-USE", ["nama"], [], true),
    ]),
    submission(
      [
        choice("Q-SEE-VIA", ["brosur"]),
        rating("Q-SPEED", 3.4),
        rating("Q-DISPLAY", 4),
        choice("Q-CURRENT", ["Riester"], [], true),
        choice("Q-COMPARE", ["sama"], [], true),
        choice("Q-MODEL", ["wall"]),
        choice("Q-CUFF-SIZE", ["adult"], cuffOptions),
        choice("Q-IMPROVE", ["dimurahkan"], [], true),
        choice("Q-LIKE", ["Bagus"], [], true),
        choice("Q-COMMENT-USE", ["tidak"], [], true),
      ],
      { respondentName: "Ibu Sari", respondentOrganization: "Klinik Sehat" },
    ),
    submission([
      choice("Q-SEE-VIA", ["demo", "brosur"]),
      rating("Q-SPEED", 4),
      choice("Q-CURRENT", ["tensimeter lama"], [], true),
      choice("Q-COMPARE", ["lebih_baik"], [], true),
    ]),
  ];

  const insights = productInsights(rows);

  it("memisahkan skor yang mencoba unit dan yang hanya melihat brosur", () => {
    const speed = insights.scores.find((item) => item.code === "Q-SPEED");
    expect(speed).toMatchObject({ direct: 4.3, brochure: 3.4, gap: true });
    expect(insights.speedNote).toBe(true);
    const power = insights.scores.find((item) => item.code === "Q-POWER");
    expect(power?.direct).toBeNull();
  });

  it("mengelompokkan merek dan sentimen", () => {
    expect(insights.competitors).toEqual([
      { label: "Lainnya", share: 33, sentiment: "PRO-50 +" },
      { label: "Omron", share: 33, sentiment: "PRO-50 +" },
      { label: "Riester / Welch Allyn", share: 33, sentiment: "Setara" },
    ]);
  });

  it("menghitung bauran model, cuff, keluhan, dan testimoni berizin", () => {
    expect(insights.models).toEqual([
      { label: "Mobile", share: 34 },
      { label: "Desk", share: 33 },
      { label: "Wall", share: 33 },
    ]);
    expect(insights.cuffs).toEqual([
      { label: "Adult", share: 100 },
      { label: "Large Adult", share: 50 },
    ]);
    expect(insights.concerns.map((item) => item.label)).toEqual(["Harga", "Konektivitas Bluetooth ke SIMRS"]);
    expect(insights.testimonials).toEqual([{ quote: "Layarnya sangat jelas", attribution: "dr. Hendra, Ka. IGD, RS Contoh" }]);
  });
});
