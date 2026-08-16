import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { Button } from "@astryxdesign/core/Button";
import { Card as AstryxCard } from "@astryxdesign/core/Card";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack, VStack } from "@astryxdesign/core/Layout";
import { List, ListItem } from "@astryxdesign/core/List";
import { Section } from "@astryxdesign/core/Section";
import { Text } from "@astryxdesign/core/Text";
import type { Card, CardSet, Experiment, Placement } from "@/lib/models";
import { CanvasGuideSvg } from "@/pages/participant/FreeCanvasExercise";
import styles from "./FreeCanvasReplay.module.css";

export interface FreeCanvasReplayProps {
  experiment: Experiment;
  cards: readonly Card[];
  placements: readonly Placement[];
  cardSets?: readonly CardSet[];
  title?: string;
}

interface ReplayGroup {
  id: string;
  label: string;
  cards: Card[];
}

type ReplayPositionStyle = CSSProperties & {
  "--replay-x": string;
  "--replay-y": string;
};

function replayGroups(
  cards: readonly Card[],
  sets: readonly CardSet[],
): ReplayGroup[] {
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

function replayPositionStyle(x: number, y: number): ReplayPositionStyle {
  return {
    "--replay-x": `${x * 100}%`,
    "--replay-y": `${y * 100}%`,
  };
}

export default function FreeCanvasReplay({
  experiment,
  cards,
  placements,
  cardSets = [],
  title = "Canvas arrangement",
}: FreeCanvasReplayProps) {
  const groups = useMemo(
    () => replayGroups(cards, cardSets),
    [cards, cardSets],
  );
  const [activeGroupId, setActiveGroupId] = useState(groups[0]?.id ?? "__all");
  const activeGroup =
    groups.find((group) => group.id === activeGroupId) ?? groups[0];

  useEffect(() => {
    if (!groups.some((group) => group.id === activeGroupId)) {
      setActiveGroupId(groups[0]?.id ?? "__all");
    }
  }, [activeGroupId, groups]);

  const placementByCard = new Map(
    placements
      .filter(
        (placement) =>
          placement.x != null &&
          placement.y != null &&
          placement.x >= 0 &&
          placement.x <= 1 &&
          placement.y >= 0 &&
          placement.y <= 1,
      )
      .map((placement) => [placement.card_id, placement]),
  );
  const activeCards = [...(activeGroup?.cards ?? [])].sort(
    (a, b) => a.order - b.order || a.label.localeCompare(b.label),
  );
  const placedCards = activeCards.filter((card) =>
    placementByCard.has(card.id),
  );
  const unplacedCards = activeCards.filter(
    (card) => !placementByCard.has(card.id),
  );

  if (cards.length === 0) {
    return (
      <EmptyState
        title="No cards to replay"
        description="This experiment does not contain any cards."
      />
    );
  }

  return (
    <VStack gap={4}>
      <HStack gap={3} hAlign="between" vAlign="center" wrap="wrap">
        <Heading level={3}>{title}</Heading>
        <Text type="supporting" color="secondary" hasTabularNumbers>
          {placedCards.length} of {activeCards.length} cards placed
        </Text>
      </HStack>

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

      <AstryxCard padding={0}>
        <section
          className={styles.canvas}
          aria-label={`Read-only canvas replay for ${activeGroup?.label ?? "cards"}`}
        >
          <CanvasGuideSvg config={experiment.canvas_config} />
          {placedCards.map((card, index) => {
            const placement = placementByCard.get(card.id)!;
            return (
              <article
                key={card.id}
                className={styles.card}
                style={{
                  ...replayPositionStyle(placement.x!, placement.y!),
                  zIndex: index + 1,
                }}
                aria-label={`${card.label}, horizontal ${Math.round(placement.x! * 100)} percent, vertical ${Math.round(placement.y! * 100)} percent`}
              >
                <Text type="label" maxLines={2}>
                  {card.label}
                </Text>
              </article>
            );
          })}
        </section>
      </AstryxCard>

      {unplacedCards.length > 0 && (
        <Section variant="muted" padding={3}>
          <List
            density="compact"
            hasDividers
            header={<Heading level={4}>Unplaced cards</Heading>}
          >
            {unplacedCards.map((card) => (
              <ListItem
                key={card.id}
                label={card.label}
                description={card.description ?? undefined}
              />
            ))}
          </List>
        </Section>
      )}
    </VStack>
  );
}
