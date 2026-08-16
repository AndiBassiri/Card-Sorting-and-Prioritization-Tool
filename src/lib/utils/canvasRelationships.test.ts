import { describe, expect, it } from "vitest";
import type { Card, Placement } from "@/lib/models";
import {
  analyzeCanvasRelationships,
  relationshipStrength,
  relationshipsForCard,
  summarizeCanvasPositions,
  type CanvasResponse,
} from "./canvasRelationships";

function card(id: string): Pick<Card, "id"> {
  return { id };
}

function placement(
  cardId: string,
  x: number | null,
  y: number | null,
): Placement {
  return {
    id: `placement-${cardId}`,
    session_id: "session",
    card_id: cardId,
    container_id: null,
    rank: null,
    x,
    y,
    updated_at: "2026-01-01T00:00:00.000Z",
  };
}

function response(sessionId: string, placements: Placement[]): CanvasResponse {
  return { sessionId, placements };
}

describe("analyzeCanvasRelationships", () => {
  it("uses k=min(3,n-1), making every pair mutual for four or fewer cards", () => {
    const cards = ["a", "b", "c", "d"].map(card);
    const relationships = analyzeCanvasRelationships(cards, [
      response("one", [
        placement("a", 0, 0),
        placement("b", 0.1, 0),
        placement("c", 0.9, 0),
        placement("d", 1, 0),
      ]),
    ]);

    expect(relationships).toHaveLength(6);
    expect(relationships.every((item) => item.score === 100)).toBe(true);
    expect(relationships.every((item) => item.strength === "strong")).toBe(
      true,
    );
  });

  it("averages the two directional nearest-neighbor matches for each response", () => {
    const cards = ["a", "b", "c", "d", "e"].map(card);
    const relationships = analyzeCanvasRelationships(cards, [
      response("one", [
        placement("a", 0, 0),
        placement("b", 0.1, 0),
        placement("c", 0.2, 0),
        placement("d", 0.3, 0),
        placement("e", 1, 0),
      ]),
    ]);

    const dToE = relationships.find(
      (item) => item.sourceId === "d" && item.targetId === "e",
    );
    const aToE = relationships.find(
      (item) => item.sourceId === "a" && item.targetId === "e",
    );

    expect(dToE?.score).toBe(50);
    expect(dToE?.strength).toBe("moderate");
    expect(aToE?.score).toBe(0);
    expect(aToE?.strength).toBe("weak");
  });

  it("breaks equal-distance ties by card id", () => {
    const cards = ["a", "b", "c", "d", "e"].map(card);
    const relationships = analyzeCanvasRelationships(cards, [
      response("one", [
        placement("a", 0.5, 0.5),
        placement("b", 0.4, 0.5),
        placement("c", 0.6, 0.5),
        placement("d", 0.5, 0.4),
        placement("e", 0.5, 0.6),
      ]),
    ]);

    expect(
      relationships.find(
        (item) => item.sourceId === "a" && item.targetId === "b",
      )?.score,
    ).toBe(100);
    expect(
      relationships.find(
        (item) => item.sourceId === "a" && item.targetId === "e",
      )?.score,
    ).toBe(50);
  });

  it("counts missing and invalid placements as zero for that completed response", () => {
    const cards = ["a", "b", "c", "d", "e"].map(card);
    const relationships = analyzeCanvasRelationships(cards, [
      response("complete", [
        placement("a", 0, 0),
        placement("b", 0.1, 0),
        placement("c", 0.2, 0),
        placement("d", 0.3, 0),
        placement("e", 1, 0),
      ]),
      response("missing", [
        placement("a", 0, 0),
        placement("b", 0.1, 0),
        placement("c", 0.2, 0),
        placement("d", 0.3, 0),
        placement("e", 2, null),
      ]),
    ]);

    const relationship = relationships.find(
      (item) => item.sourceId === "a" && item.targetId === "b",
    );
    expect(relationship?.score).toBe(100);
    expect(relationship?.responseCount).toBe(2);
    expect(
      relationships.find(
        (item) => item.sourceId === "d" && item.targetId === "e",
      )?.score,
    ).toBe(25);
  });

  it("returns stable weak relationships when there are no responses", () => {
    expect(analyzeCanvasRelationships([card("a"), card("b")], [])).toEqual([
      {
        sourceId: "a",
        targetId: "b",
        score: 0,
        strength: "weak",
        responseCount: 0,
      },
    ]);
  });
});

describe("position and relationship helpers", () => {
  it("computes mean positions and RMS dispersion while omitting missing points", () => {
    const summaries = summarizeCanvasPositions(
      [card("a"), card("b")],
      [
        response("one", [placement("a", 0.25, 0.25)]),
        response("two", [placement("a", 0.75, 0.75), placement("b", 0.5, 0.5)]),
      ],
    );

    expect(summaries[0].x).toBe(0.5);
    expect(summaries[0].y).toBe(0.5);
    expect(summaries[0].dispersion).toBeCloseTo(Math.sqrt(0.125));
    expect(summaries[0].points).toHaveLength(2);
    expect(summaries[1].dispersion).toBe(0);
  });

  it("classifies thresholds and ranks a selected card’s neighbors", () => {
    expect(relationshipStrength(70)).toBe("strong");
    expect(relationshipStrength(69)).toBe("moderate");
    expect(relationshipStrength(40)).toBe("moderate");
    expect(relationshipStrength(39)).toBe("weak");

    const ranked = relationshipsForCard("a", [
      {
        sourceId: "a",
        targetId: "c",
        score: 40,
        strength: "moderate",
        responseCount: 1,
      },
      {
        sourceId: "a",
        targetId: "b",
        score: 80,
        strength: "strong",
        responseCount: 1,
      },
    ]);
    expect(ranked.map((item) => item.relatedCardId)).toEqual(["b", "c"]);
  });
});
