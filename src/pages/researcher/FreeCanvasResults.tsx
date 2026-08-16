import { useEffect, useMemo, useState, type KeyboardEvent } from "react";
import { Button } from "@astryxdesign/core/Button";
import { Card as AstryxCard } from "@astryxdesign/core/Card";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack, VStack } from "@astryxdesign/core/Layout";
import { List, ListItem } from "@astryxdesign/core/List";
import { Section } from "@astryxdesign/core/Section";
import { Text } from "@astryxdesign/core/Text";
import { Token } from "@astryxdesign/core/Token";
import { useTheme } from "@astryxdesign/core/theme";
import type { Card, CardSet, Experiment } from "@/lib/models";
import {
  analyzeCanvasRelationships,
  relationshipsForCard,
  summarizeCanvasPositions,
  type CanvasRelationship,
  type CanvasResponse,
  type RelationshipStrength,
} from "@/lib/utils/canvasRelationships";
import { CanvasGuideSvg } from "@/pages/participant/FreeCanvasExercise";
import styles from "./FreeCanvasResults.module.css";

export interface FreeCanvasResultsProps {
  experiment: Experiment;
  cards: readonly Card[];
  responses: readonly CanvasResponse[];
  cardSets?: readonly CardSet[];
}

interface CardGroup {
  id: string;
  label: string;
  cards: Card[];
}

interface NetworkNode {
  card: Card;
  x: number;
  y: number;
}

function cardGroups(
  cards: readonly Card[],
  sets: readonly CardSet[],
): CardGroup[] {
  const sortedSets = [...sets].sort((a, b) => a.order - b.order);
  if (sortedSets.length > 0) {
    const groups = sortedSets
      .map((set) => ({
        id: set.id,
        label: set.name,
        cards: cards.filter((card) => card.set_id === set.id),
      }))
      .filter((group) => group.cards.length > 0);
    const uncategorized = cards.filter((card) => card.set_id == null);
    if (uncategorized.length > 0) {
      groups.push({
        id: "__uncategorized",
        label: "Uncategorized",
        cards: uncategorized,
      });
    }
    return groups;
  }

  const setIds = [
    ...new Set(
      cards.map((card) => card.set_id).filter((id): id is string => id != null),
    ),
  ];
  if (setIds.length > 1) {
    return setIds.map((id, index) => ({
      id,
      label: `Card set ${index + 1}`,
      cards: cards.filter((card) => card.set_id === id),
    }));
  }

  return [{ id: "__all", label: "All cards", cards: [...cards] }];
}

function networkNodes(cards: readonly Card[]): NetworkNode[] {
  if (cards.length === 1) return [{ card: cards[0], x: 50, y: 35 }];
  return cards.map((card, index) => {
    const angle = (Math.PI * 2 * index) / cards.length - Math.PI / 2;
    return {
      card,
      x: 50 + Math.cos(angle) * 38,
      y: 35 + Math.sin(angle) * 27,
    };
  });
}

function activateWithKeyboard(
  event: KeyboardEvent<SVGGElement>,
  action: () => void,
) {
  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    action();
  }
}

function strengthToken(
  strength: RelationshipStrength,
): "green" | "orange" | "gray" {
  if (strength === "strong") return "green";
  if (strength === "moderate") return "orange";
  return "gray";
}

function relationshipColor(
  relationship: CanvasRelationship,
  colors: Record<RelationshipStrength, string>,
): string {
  return colors[relationship.strength];
}

export default function FreeCanvasResults({
  experiment,
  cards,
  responses,
  cardSets = [],
}: FreeCanvasResultsProps) {
  const { token } = useTheme();
  const groups = useMemo(() => cardGroups(cards, cardSets), [cards, cardSets]);
  const [activeGroupId, setActiveGroupId] = useState(groups[0]?.id ?? "__all");
  const activeGroup =
    groups.find((group) => group.id === activeGroupId) ?? groups[0];
  const activeCards = useMemo(() => activeGroup?.cards ?? [], [activeGroup]);
  const [selectedCardId, setSelectedCardId] = useState(
    activeCards[0]?.id ?? "",
  );
  const [showWeak, setShowWeak] = useState(false);
  const [selectedParticipantId, setSelectedParticipantId] = useState<
    string | null
  >(null);

  useEffect(() => {
    if (!groups.some((group) => group.id === activeGroupId)) {
      setActiveGroupId(groups[0]?.id ?? "__all");
    }
  }, [activeGroupId, groups]);

  useEffect(() => {
    if (!activeCards.some((card) => card.id === selectedCardId)) {
      setSelectedCardId(activeCards[0]?.id ?? "");
    }
    setSelectedParticipantId(null);
  }, [activeCards, selectedCardId]);

  const relationships = useMemo(
    () => analyzeCanvasRelationships(activeCards, responses),
    [activeCards, responses],
  );
  const positionSummaries = useMemo(
    () => summarizeCanvasPositions(activeCards, responses),
    [activeCards, responses],
  );
  const nodes = useMemo(() => networkNodes(activeCards), [activeCards]);
  const nodeById = new Map(nodes.map((node) => [node.card.id, node]));
  const cardById = new Map(activeCards.map((card) => [card.id, card]));
  const visibleRelationships = relationships.filter(
    (item) => showWeak || item.strength !== "weak",
  );
  const rankedRelationships = relationshipsForCard(
    selectedCardId,
    relationships,
  );
  const selectedCard = cardById.get(selectedCardId);
  const selectedSummary = positionSummaries.find(
    (summary) => summary.cardId === selectedCardId,
  );
  const selectedParticipantIndex =
    selectedSummary?.points.findIndex(
      (point) => point.sessionId === selectedParticipantId,
    ) ?? -1;

  const colors: Record<RelationshipStrength, string> = {
    strong: token("--color-data-categorical-green"),
    moderate: token("--color-data-categorical-orange"),
    weak: token("--color-data-neutral"),
  };
  const nodeFill = token("--color-accent");
  const nodeIdleFill = token("--color-background-card");
  const nodeStroke = token("--color-border-emphasized");
  const selectedText = token("--color-on-accent");
  const idleText = token("--color-text-primary");
  const pointFill = token("--color-data-categorical-blue");
  const averageFill = token("--color-data-categorical-purple");
  const labelSize = token("--font-size-sm");

  if (cards.length === 0) {
    return (
      <EmptyState
        title="No canvas cards"
        description="Add cards to this experiment before relationship results can be calculated."
      />
    );
  }

  return (
    <VStack gap={6}>
      <VStack gap={1}>
        <Heading level={2}>Canvas relationships</Heading>
        <Text type="supporting" color="secondary">
          Based on {responses.length} completed{" "}
          {responses.length === 1 ? "response" : "responses"}. Each link
          reflects mutual nearest-neighbor placement.
        </Text>
      </VStack>

      {groups.length > 1 && (
        <HStack gap={2} wrap="wrap">
          {groups.map((group) => (
            <Button
              key={group.id}
              label={group.label}
              size="sm"
              variant={group.id === activeGroup?.id ? "primary" : "secondary"}
              onClick={() => setActiveGroupId(group.id)}
            />
          ))}
        </HStack>
      )}

      <HStack gap={4} wrap="wrap" vAlign="center">
        <Token label="Strong ≥70%" color="green" size="sm" />
        <Token label="Moderate 40–69%" color="orange" size="sm" />
        <Token label="Weak <40%" color="gray" size="sm" />
        {relationships.some((item) => item.strength === "weak") && (
          <Button
            label={showWeak ? "Hide weak links" : "Show weak links"}
            size="sm"
            variant="ghost"
            onClick={() => setShowWeak((current) => !current)}
          />
        )}
      </HStack>

      <AstryxCard padding={2}>
        <svg
          className={styles.network}
          viewBox="0 0 100 70"
          role="group"
          aria-label={`Relationship network for ${activeGroup?.label ?? "canvas cards"}`}
        >
          <g aria-hidden="true">
            {visibleRelationships.map((relationship) => {
              const source = nodeById.get(relationship.sourceId);
              const target = nodeById.get(relationship.targetId);
              if (!source || !target) return null;
              return (
                <line
                  key={`${relationship.sourceId}-${relationship.targetId}`}
                  x1={source.x}
                  y1={source.y}
                  x2={target.x}
                  y2={target.y}
                  stroke={relationshipColor(relationship, colors)}
                  strokeWidth={0.5 + relationship.score / 40}
                  opacity={0.35 + relationship.score / 155}
                  vectorEffect="non-scaling-stroke"
                />
              );
            })}
          </g>
          {nodes.map((node) => {
            const isSelected = node.card.id === selectedCardId;
            return (
              <g
                key={node.card.id}
                className={styles.networkNode}
                role="button"
                tabIndex={0}
                aria-label={`Select ${node.card.label}`}
                aria-pressed={isSelected}
                transform={`translate(${node.x} ${node.y})`}
                onClick={() => setSelectedCardId(node.card.id)}
                onKeyDown={(event) =>
                  activateWithKeyboard(event, () =>
                    setSelectedCardId(node.card.id),
                  )
                }
              >
                <circle
                  r="5"
                  fill={isSelected ? nodeFill : nodeIdleFill}
                  stroke={isSelected ? nodeFill : nodeStroke}
                  vectorEffect="non-scaling-stroke"
                />
                <text
                  y="0.5"
                  fill={isSelected ? selectedText : idleText}
                  fontSize={labelSize}
                  textAnchor="middle"
                  dominantBaseline="middle"
                >
                  {node.card.label.length > 16
                    ? `${node.card.label.slice(0, 15)}…`
                    : node.card.label}
                </text>
              </g>
            );
          })}
        </svg>
      </AstryxCard>

      <Section variant="transparent" padding={0}>
        <VStack gap={3}>
          <Heading level={3}>
            {selectedCard
              ? `Related to ${selectedCard.label}`
              : "Related cards"}
          </Heading>
          {rankedRelationships.length === 0 ? (
            <Text type="supporting" color="secondary">
              No relationships are available for this card yet.
            </Text>
          ) : (
            <List
              density="compact"
              hasDividers
              header={
                <Text type="supporting" color="secondary">
                  Ranked by aggregate relationship strength
                </Text>
              }
            >
              {rankedRelationships.map((relationship) => (
                <ListItem
                  key={relationship.relatedCardId}
                  label={
                    cardById.get(relationship.relatedCardId)?.label ??
                    "Unknown card"
                  }
                  description={`${relationship.score}% relationship across ${relationship.responseCount} responses`}
                  endContent={
                    <Token
                      label={relationship.strength}
                      color={strengthToken(relationship.strength)}
                      size="sm"
                    />
                  }
                  onClick={() => setSelectedCardId(relationship.relatedCardId)}
                />
              ))}
            </List>
          )}
        </VStack>
      </Section>

      {experiment.canvas_config?.subtype === "axis_map" && (
        <VStack gap={3}>
          <VStack gap={1}>
            <Heading level={3}>Position summary</Heading>
            <Text type="supporting" color="secondary">
              Participant points and the average position for{" "}
              {selectedCard?.label ?? "the selected card"}.
            </Text>
          </VStack>

          {selectedSummary?.x == null || selectedSummary.y == null ? (
            <EmptyState
              title="No positions for this card"
              description="Completed responses with valid coordinates will appear here."
              isCompact
            />
          ) : (
            <>
              <AstryxCard padding={0}>
                <section
                  className={styles.positionCanvas}
                  aria-label={`Position summary for ${selectedCard?.label ?? "selected card"}`}
                >
                  <CanvasGuideSvg config={experiment.canvas_config} />
                  <svg
                    className={styles.positionPoints}
                    viewBox="0 0 100 100"
                    preserveAspectRatio="none"
                  >
                    {selectedSummary.points.map((point, index) => {
                      const isSelected =
                        point.sessionId === selectedParticipantId;
                      return (
                        <g
                          key={point.sessionId}
                          className={styles.positionPoint}
                          role="button"
                          tabIndex={0}
                          aria-label={`Select response ${index + 1}, horizontal ${Math.round(point.x * 100)} percent, vertical ${Math.round(point.y * 100)} percent`}
                          aria-pressed={isSelected}
                          transform={`translate(${point.x * 100} ${point.y * 100})`}
                          onClick={() =>
                            setSelectedParticipantId(point.sessionId)
                          }
                          onKeyDown={(event) =>
                            activateWithKeyboard(event, () =>
                              setSelectedParticipantId(point.sessionId),
                            )
                          }
                        >
                          <circle
                            r={isSelected ? 2 : 1.25}
                            fill={pointFill}
                            opacity={isSelected ? 1 : 0.55}
                            vectorEffect="non-scaling-stroke"
                          />
                        </g>
                      );
                    })}
                    <circle
                      cx={selectedSummary.x * 100}
                      cy={selectedSummary.y * 100}
                      r="3"
                      fill={averageFill}
                      stroke={nodeIdleFill}
                      strokeWidth="1"
                      vectorEffect="non-scaling-stroke"
                      aria-label="Average position"
                    />
                  </svg>
                </section>
              </AstryxCard>

              <HStack gap={4} wrap="wrap">
                <Text type="supporting" hasTabularNumbers>
                  Average: {Math.round(selectedSummary.x * 100)}% horizontal,{" "}
                  {Math.round(selectedSummary.y * 100)}% vertical
                </Text>
                <Text type="supporting" hasTabularNumbers>
                  Dispersion:{" "}
                  {Math.round((selectedSummary.dispersion ?? 0) * 100)}%
                </Text>
                {selectedParticipantIndex >= 0 && (
                  <Token
                    label={`Response ${selectedParticipantIndex + 1} selected`}
                    color="blue"
                    size="sm"
                  />
                )}
              </HStack>
            </>
          )}
        </VStack>
      )}
    </VStack>
  );
}
