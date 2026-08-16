import type { Card, Placement } from "@/lib/models";

export type RelationshipStrength = "strong" | "moderate" | "weak";

export interface CanvasResponse {
  sessionId: string;
  placements: readonly Placement[];
}

export interface CanvasRelationship {
  sourceId: string;
  targetId: string;
  /** Aggregate directional-neighbor match, expressed as a whole percentage. */
  score: number;
  strength: RelationshipStrength;
  /** Number of completed responses included in the aggregate. */
  responseCount: number;
}

export interface CanvasPositionPoint {
  sessionId: string;
  x: number;
  y: number;
}

export interface CanvasPositionSummary {
  cardId: string;
  x: number | null;
  y: number | null;
  /** Root-mean-square distance from the average normalized position. */
  dispersion: number | null;
  points: CanvasPositionPoint[];
}

interface Point {
  x: number;
  y: number;
}

function isCoordinate(value: number | null): value is number {
  return value != null && Number.isFinite(value) && value >= 0 && value <= 1;
}

function responsePointMap(
  response: CanvasResponse,
  allowedCardIds: ReadonlySet<string>,
): Map<string, Point> {
  const points = new Map<string, Point>();

  for (const placement of response.placements) {
    if (
      allowedCardIds.has(placement.card_id) &&
      isCoordinate(placement.x) &&
      isCoordinate(placement.y)
    ) {
      points.set(placement.card_id, { x: placement.x, y: placement.y });
    }
  }

  return points;
}

function pairKey(firstId: string, secondId: string): string {
  return firstId < secondId
    ? `${firstId}\u0000${secondId}`
    : `${secondId}\u0000${firstId}`;
}

export function relationshipStrength(score: number): RelationshipStrength {
  if (score >= 70) return "strong";
  if (score >= 40) return "moderate";
  return "weak";
}

/**
 * Calculates proximity relationships for a single card set.
 *
 * Every card nominates k=min(3, cardCount-1) nearest neighbors per response.
 * A pair receives 0, 0.5, or 1 for the response depending on whether neither,
 * one, or both cards nominate the other. Missing/invalid placements contribute
 * zero, so every completed response has equal weight in the aggregate.
 */
export function analyzeCanvasRelationships(
  cards: readonly Pick<Card, "id">[],
  responses: readonly CanvasResponse[],
): CanvasRelationship[] {
  const uniqueCardIds = [...new Set(cards.map((card) => card.id))].sort();
  const cardIdSet = new Set(uniqueCardIds);
  const neighborCount = Math.min(3, Math.max(0, uniqueCardIds.length - 1));
  const aggregateScores = new Map<string, number>();

  for (let first = 0; first < uniqueCardIds.length; first += 1) {
    for (let second = first + 1; second < uniqueCardIds.length; second += 1) {
      aggregateScores.set(
        pairKey(uniqueCardIds[first], uniqueCardIds[second]),
        0,
      );
    }
  }

  for (const response of responses) {
    const points = responsePointMap(response, cardIdSet);
    const nearestByCard = new Map<string, Set<string>>();

    for (const cardId of uniqueCardIds) {
      const origin = points.get(cardId);
      if (!origin) {
        nearestByCard.set(cardId, new Set());
        continue;
      }

      const nearest = uniqueCardIds
        .filter((otherId) => otherId !== cardId && points.has(otherId))
        .map((otherId) => {
          const other = points.get(otherId)!;
          const dx = other.x - origin.x;
          const dy = other.y - origin.y;
          return { cardId: otherId, squaredDistance: dx * dx + dy * dy };
        })
        .sort(
          (a, b) =>
            a.squaredDistance - b.squaredDistance ||
            a.cardId.localeCompare(b.cardId),
        )
        .slice(0, neighborCount)
        .map((item) => item.cardId);

      nearestByCard.set(cardId, new Set(nearest));
    }

    for (let first = 0; first < uniqueCardIds.length; first += 1) {
      for (let second = first + 1; second < uniqueCardIds.length; second += 1) {
        const sourceId = uniqueCardIds[first];
        const targetId = uniqueCardIds[second];
        const directionalScore =
          (Number(nearestByCard.get(sourceId)?.has(targetId) ?? false) +
            Number(nearestByCard.get(targetId)?.has(sourceId) ?? false)) /
          2;
        const key = pairKey(sourceId, targetId);
        aggregateScores.set(
          key,
          (aggregateScores.get(key) ?? 0) + directionalScore,
        );
      }
    }
  }

  const responseCount = responses.length;
  const relationships: CanvasRelationship[] = [];

  for (let first = 0; first < uniqueCardIds.length; first += 1) {
    for (let second = first + 1; second < uniqueCardIds.length; second += 1) {
      const sourceId = uniqueCardIds[first];
      const targetId = uniqueCardIds[second];
      const total = aggregateScores.get(pairKey(sourceId, targetId)) ?? 0;
      const score =
        responseCount === 0 ? 0 : Math.round((total / responseCount) * 100);

      relationships.push({
        sourceId,
        targetId,
        score,
        strength: relationshipStrength(score),
        responseCount,
      });
    }
  }

  return relationships.sort(
    (a, b) =>
      b.score - a.score ||
      a.sourceId.localeCompare(b.sourceId) ||
      a.targetId.localeCompare(b.targetId),
  );
}

export function summarizeCanvasPositions(
  cards: readonly Pick<Card, "id">[],
  responses: readonly CanvasResponse[],
): CanvasPositionSummary[] {
  const uniqueCardIds = [...new Set(cards.map((card) => card.id))];
  const cardIdSet = new Set(uniqueCardIds);
  const pointsByCard = new Map<string, CanvasPositionPoint[]>(
    uniqueCardIds.map((cardId) => [cardId, []]),
  );

  for (const response of responses) {
    const points = responsePointMap(response, cardIdSet);
    for (const [cardId, point] of points) {
      pointsByCard
        .get(cardId)
        ?.push({ sessionId: response.sessionId, ...point });
    }
  }

  return uniqueCardIds.map((cardId) => {
    const points = pointsByCard.get(cardId) ?? [];
    if (points.length === 0) {
      return { cardId, x: null, y: null, dispersion: null, points };
    }

    const x = points.reduce((sum, point) => sum + point.x, 0) / points.length;
    const y = points.reduce((sum, point) => sum + point.y, 0) / points.length;
    const meanSquaredDistance =
      points.reduce((sum, point) => {
        const dx = point.x - x;
        const dy = point.y - y;
        return sum + dx * dx + dy * dy;
      }, 0) / points.length;

    return {
      cardId,
      x,
      y,
      dispersion: Math.sqrt(meanSquaredDistance),
      points,
    };
  });
}

export function relationshipsForCard(
  cardId: string,
  relationships: readonly CanvasRelationship[],
): Array<CanvasRelationship & { relatedCardId: string }> {
  return relationships
    .filter((item) => item.sourceId === cardId || item.targetId === cardId)
    .map((item) => ({
      ...item,
      relatedCardId: item.sourceId === cardId ? item.targetId : item.sourceId,
    }))
    .sort(
      (a, b) =>
        b.score - a.score || a.relatedCardId.localeCompare(b.relatedCardId),
    );
}
