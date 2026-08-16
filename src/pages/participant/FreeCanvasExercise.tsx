import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Card as AstryxCard } from "@astryxdesign/core/Card";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack, VStack } from "@astryxdesign/core/Layout";
import { Section } from "@astryxdesign/core/Section";
import { Text } from "@astryxdesign/core/Text";
import { useTheme } from "@astryxdesign/core/theme";
import type { CanvasConfig, Card, Experiment, Placement } from "@/lib/models";
import styles from "./FreeCanvasExercise.module.css";

export interface CanvasPlacementDraft {
  card_id: string;
  x: number;
  y: number;
}

export interface FreeCanvasExerciseProps {
  experiment: Experiment;
  /** Pass only the cards for the active set. */
  cards: readonly Card[];
  /** Existing placements may include other sets; they are filtered by card id. */
  placements?: readonly Placement[];
  onSave?: (placements: CanvasPlacementDraft[]) => void | Promise<void>;
  /** Called only after a successful final save of a fully placed set. */
  onSetComplete?: (placements: CanvasPlacementDraft[]) => void | Promise<void>;
  completionLabel?: string;
  autosaveDelay?: number;
}

type PositionMap = Map<string, { x: number; y: number }>;
type SaveStatus = "idle" | "saving" | "saved" | "error";

interface DragState {
  cardId: string;
  pointerId: number;
  preview: { x: number; y: number } | null;
}

type CanvasPositionStyle = CSSProperties & {
  "--canvas-x": string;
  "--canvas-y": string;
};

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.min(maximum, Math.max(minimum, value));
}

function buildPositionMap(
  cards: readonly Card[],
  placements: readonly Placement[],
): PositionMap {
  const cardIds = new Set(cards.map((card) => card.id));
  const positions: PositionMap = new Map();

  for (const placement of placements) {
    if (
      cardIds.has(placement.card_id) &&
      placement.x != null &&
      placement.y != null &&
      Number.isFinite(placement.x) &&
      Number.isFinite(placement.y) &&
      placement.x >= 0 &&
      placement.x <= 1 &&
      placement.y >= 0 &&
      placement.y <= 1
    ) {
      positions.set(placement.card_id, { x: placement.x, y: placement.y });
    }
  }

  return positions;
}

function toDrafts(
  cards: readonly Card[],
  positions: PositionMap,
): CanvasPlacementDraft[] {
  return cards.flatMap((card) => {
    const position = positions.get(card.id);
    return position ? [{ card_id: card.id, ...position }] : [];
  });
}

function positionStyle(x: number, y: number): CanvasPositionStyle {
  return {
    "--canvas-x": `${x * 100}%`,
    "--canvas-y": `${y * 100}%`,
  };
}

function handleActivationKey(event: KeyboardEvent, action: () => void) {
  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    action();
  }
}

export function CanvasGuideSvg({ config }: { config: CanvasConfig | null }) {
  const { token } = useTheme();
  const guideColor = token("--color-border-emphasized");
  const labelColor = token("--color-text-secondary");
  const labelSize = token("--font-size-sm");

  if (!config) return null;

  if (config.subtype === "axis_map") {
    return (
      <svg
        className={styles.guides}
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <line
          x1="50"
          y1="0"
          x2="50"
          y2="100"
          stroke={guideColor}
          vectorEffect="non-scaling-stroke"
        />
        <line
          x1="0"
          y1="50"
          x2="100"
          y2="50"
          stroke={guideColor}
          vectorEffect="non-scaling-stroke"
        />
        <text
          x="2"
          y="48"
          fill={labelColor}
          fontSize={labelSize}
          textAnchor="start"
        >
          {config.x_min_label}
        </text>
        <text
          x="98"
          y="48"
          fill={labelColor}
          fontSize={labelSize}
          textAnchor="end"
        >
          {config.x_max_label}
        </text>
        <text
          x="52"
          y="5"
          fill={labelColor}
          fontSize={labelSize}
          textAnchor="start"
        >
          {config.y_max_label}
        </text>
        <text
          x="52"
          y="97"
          fill={labelColor}
          fontSize={labelSize}
          textAnchor="start"
        >
          {config.y_min_label}
        </text>
      </svg>
    );
  }

  const labels = config.section_labels ?? ["", "", ""];
  const isVertical = config.orientation === "vertical";

  return (
    <svg
      className={styles.guides}
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      {isVertical ? (
        <>
          <line
            x1="33.333"
            y1="0"
            x2="33.333"
            y2="100"
            stroke={guideColor}
            vectorEffect="non-scaling-stroke"
          />
          <line
            x1="66.667"
            y1="0"
            x2="66.667"
            y2="100"
            stroke={guideColor}
            vectorEffect="non-scaling-stroke"
          />
        </>
      ) : (
        <>
          <line
            x1="0"
            y1="33.333"
            x2="100"
            y2="33.333"
            stroke={guideColor}
            vectorEffect="non-scaling-stroke"
          />
          <line
            x1="0"
            y1="66.667"
            x2="100"
            y2="66.667"
            stroke={guideColor}
            vectorEffect="non-scaling-stroke"
          />
        </>
      )}
      {labels.map(
        (label, index) =>
          label.trim() && (
            <text
              key={`${label}-${index}`}
              x={isVertical ? 16.667 + index * 33.333 : 2}
              y={isVertical ? 5 : 16.667 + index * 33.333}
              fill={labelColor}
              fontSize={labelSize}
              textAnchor={isVertical ? "middle" : "start"}
            >
              {label}
            </text>
          ),
      )}
    </svg>
  );
}

export default function FreeCanvasExercise({
  experiment,
  cards,
  placements = [],
  onSave,
  onSetComplete,
  completionLabel = "Continue",
  autosaveDelay = 600,
}: FreeCanvasExerciseProps) {
  const headingId = useId();
  const sortedCards = useMemo(
    () =>
      [...cards].sort(
        (a, b) => a.order - b.order || a.label.localeCompare(b.label),
      ),
    [cards],
  );
  const placementSignature = placements
    .map(
      (item) =>
        `${item.card_id}:${item.x ?? ""}:${item.y ?? ""}:${item.updated_at}`,
    )
    .sort()
    .join("|");
  const cardSignature = sortedCards.map((card) => card.id).join("|");
  const [positions, setPositions] = useState<PositionMap>(() =>
    buildPositionMap(sortedCards, placements),
  );
  const [dragging, setDragging] = useState<DragState | null>(null);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle");
  const [isCompleting, setIsCompleting] = useState(false);
  const canvasRef = useRef<HTMLElement | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const saveSequenceRef = useRef(0);
  const positionsRef = useRef(positions);
  positionsRef.current = positions;

  useEffect(() => {
    const next = buildPositionMap(sortedCards, placements);
    positionsRef.current = next;
    setPositions(next);
    setSaveStatus("idle");
  }, [cardSignature, placementSignature]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(
    () => () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    },
    [],
  );

  const persist = useCallback(
    async (next: PositionMap): Promise<boolean> => {
      if (!onSave) return true;
      const sequence = saveSequenceRef.current + 1;
      saveSequenceRef.current = sequence;
      setSaveStatus("saving");

      try {
        await onSave(toDrafts(sortedCards, next));
        if (saveSequenceRef.current === sequence) setSaveStatus("saved");
        return true;
      } catch {
        if (saveSequenceRef.current === sequence) setSaveStatus("error");
        return false;
      }
    },
    [onSave, sortedCards],
  );

  const scheduleSave = useCallback(
    (next: PositionMap) => {
      if (!onSave) return;
      if (debounceRef.current) clearTimeout(debounceRef.current);
      setSaveStatus("idle");
      debounceRef.current = setTimeout(() => {
        debounceRef.current = null;
        void persist(next);
      }, autosaveDelay);
    },
    [autosaveDelay, onSave, persist],
  );

  function commit(next: PositionMap) {
    positionsRef.current = next;
    setPositions(next);
    scheduleSave(next);
  }

  function canvasBounds(cardElement?: HTMLElement) {
    const canvas = canvasRef.current;
    if (!canvas) {
      return { minX: 0, maxX: 1, minY: 0, maxY: 1 };
    }

    const canvasRect = canvas.getBoundingClientRect();
    const cardRect = cardElement?.getBoundingClientRect();
    const computed = window.getComputedStyle(canvas);
    const spacingTwelve = Number.parseFloat(
      computed.getPropertyValue("--spacing-12"),
    );
    const spacingTen = Number.parseFloat(
      computed.getPropertyValue("--spacing-10"),
    );
    const expectedWidth = Number.isFinite(spacingTwelve)
      ? spacingTwelve * 3
      : 0;
    const expectedHeight = Number.isFinite(spacingTen) ? spacingTen : 0;
    const halfWidth = Math.min(
      0.5,
      Math.max(cardRect?.width ?? 0, expectedWidth) / canvasRect.width / 2,
    );
    const halfHeight = Math.min(
      0.5,
      Math.max(cardRect?.height ?? 0, expectedHeight) / canvasRect.height / 2,
    );

    return {
      minX: halfWidth,
      maxX: 1 - halfWidth,
      minY: halfHeight,
      maxY: 1 - halfHeight,
    };
  }

  function placeAtKeyboardDefault(cardId: string, cardElement: HTMLElement) {
    const index = sortedCards.findIndex((card) => card.id === cardId);
    const bounds = canvasBounds(cardElement);
    const next = new Map(positionsRef.current);
    next.set(cardId, {
      x: clamp(0.2 + (index % 4) * 0.2, bounds.minX, bounds.maxX),
      y: clamp(
        0.2 + (Math.floor(index / 4) % 3) * 0.3,
        bounds.minY,
        bounds.maxY,
      ),
    });
    commit(next);
  }

  function beginDrag(
    event: ReactPointerEvent<HTMLButtonElement>,
    cardId: string,
  ) {
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    setDragging({
      cardId,
      pointerId: event.pointerId,
      preview: positionsRef.current.get(cardId) ?? null,
    });
  }

  function positionFromPointer(
    event: ReactPointerEvent<HTMLButtonElement>,
  ): { x: number; y: number } | null {
    const canvas = canvasRef.current;
    if (!canvas) return null;

    const canvasRect = canvas.getBoundingClientRect();
    const isInside =
      event.clientX >= canvasRect.left &&
      event.clientX <= canvasRect.right &&
      event.clientY >= canvasRect.top &&
      event.clientY <= canvasRect.bottom;
    if (!isInside || canvasRect.width <= 0 || canvasRect.height <= 0) {
      return null;
    }

    const bounds = canvasBounds(event.currentTarget);
    return {
      x: clamp(
        (event.clientX - canvasRect.left) / canvasRect.width,
        bounds.minX,
        bounds.maxX,
      ),
      y: clamp(
        (event.clientY - canvasRect.top) / canvasRect.height,
        bounds.minY,
        bounds.maxY,
      ),
    };
  }

  function previewDrag(event: ReactPointerEvent<HTMLButtonElement>) {
    if (!dragging || dragging.pointerId !== event.pointerId) return;
    const preview = positionFromPointer(event);
    setDragging((current) => (current ? { ...current, preview } : null));
  }

  function finishDrag(event: ReactPointerEvent<HTMLButtonElement>) {
    if (!dragging || dragging.pointerId !== event.pointerId) return;
    const next = new Map(positionsRef.current);
    const position = positionFromPointer(event);
    if (position) {
      next.set(dragging.cardId, position);
    } else {
      next.delete(dragging.cardId);
    }

    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    setDragging(null);
    commit(next);
  }

  function movePlacedCard(
    event: KeyboardEvent<HTMLButtonElement>,
    cardId: string,
  ) {
    const position = positionsRef.current.get(cardId);
    if (!position) return;

    const deltaByKey: Record<string, { x: number; y: number }> = {
      ArrowLeft: { x: -0.02, y: 0 },
      ArrowRight: { x: 0.02, y: 0 },
      ArrowUp: { x: 0, y: -0.02 },
      ArrowDown: { x: 0, y: 0.02 },
    };
    const delta = deltaByKey[event.key];

    if (delta) {
      event.preventDefault();
      const bounds = canvasBounds(event.currentTarget);
      const next = new Map(positionsRef.current);
      next.set(cardId, {
        x: clamp(position.x + delta.x, bounds.minX, bounds.maxX),
        y: clamp(position.y + delta.y, bounds.minY, bounds.maxY),
      });
      commit(next);
    } else if (event.key === "Delete" || event.key === "Backspace") {
      event.preventDefault();
      const next = new Map(positionsRef.current);
      next.delete(cardId);
      commit(next);
    }
  }

  async function completeSet() {
    if (positionsRef.current.size !== sortedCards.length || isCompleting)
      return;
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
      debounceRef.current = null;
    }

    setIsCompleting(true);
    try {
      const didSave = await persist(positionsRef.current);
      if (didSave) {
        await onSetComplete?.(toDrafts(sortedCards, positionsRef.current));
      }
    } catch {
      setSaveStatus("error");
    } finally {
      setIsCompleting(false);
    }
  }

  const unplacedCards = sortedCards.filter((card) => !positions.has(card.id));
  const allPlaced = sortedCards.length > 0 && unplacedCards.length === 0;
  const config = experiment.canvas_config;

  return (
    <VStack gap={4} padding={4}>
      <VStack gap={1}>
        <Heading id={headingId} level={2}>
          Arrange the cards
        </Heading>
        <Text type="supporting" color="secondary">
          Drag every card from the tray onto the canvas. Cards may overlap;
          their exact position is saved.
        </Text>
      </VStack>

      {saveStatus === "error" && (
        <Banner
          status="error"
          title="Your latest changes were not saved"
          description="Check your connection and retry before continuing."
          endContent={
            <Button
              label="Retry save"
              size="sm"
              onClick={() => void persist(positionsRef.current)}
            />
          }
        />
      )}

      <Section variant="muted" padding={3}>
        <VStack gap={2}>
          <HStack gap={2} hAlign="between" vAlign="center" wrap="wrap">
            <Heading level={3}>Unplaced cards</Heading>
            <Text type="supporting" color="secondary" hasTabularNumbers>
              {unplacedCards.length} remaining
            </Text>
          </HStack>
          {unplacedCards.length === 0 ? (
            <Text type="supporting" color="secondary">
              Every card is on the canvas.
            </Text>
          ) : (
            <HStack gap={2} wrap="wrap">
              {unplacedCards.map((card) => (
                <button
                  key={card.id}
                  type="button"
                  className={`${styles.trayCard} ${dragging?.cardId === card.id ? styles.dragging : ""}`}
                  onPointerDown={(event) => beginDrag(event, card.id)}
                  onPointerMove={previewDrag}
                  onPointerUp={finishDrag}
                  onPointerCancel={() => setDragging(null)}
                  onKeyDown={(event) =>
                    handleActivationKey(event, () =>
                      placeAtKeyboardDefault(card.id, event.currentTarget),
                    )
                  }
                  aria-description={
                    card.description ??
                    "Press Enter to place at a starting position, then use arrow keys to move."
                  }
                >
                  <Text type="label">{card.label}</Text>
                </button>
              ))}
            </HStack>
          )}
        </VStack>
      </Section>

      <AstryxCard padding={0} elevation="low">
        <section
          ref={(element) => {
            canvasRef.current = element;
          }}
          className={styles.canvas}
          aria-labelledby={headingId}
          data-canvas-subtype={config?.subtype ?? "none"}
        >
          <CanvasGuideSvg config={config} />
          {sortedCards.flatMap((card, index) => {
            const position = positions.get(card.id);
            if (!position) return [];
            const visiblePosition =
              dragging?.cardId === card.id && dragging.preview
                ? dragging.preview
                : position;
            return [
              <button
                key={card.id}
                type="button"
                className={`${styles.canvasCard} ${dragging?.cardId === card.id ? styles.dragging : ""}`}
                style={{
                  ...positionStyle(visiblePosition.x, visiblePosition.y),
                  zIndex:
                    dragging?.cardId === card.id
                      ? sortedCards.length + 1
                      : index + 1,
                }}
                onPointerDown={(event) => beginDrag(event, card.id)}
                onPointerMove={previewDrag}
                onPointerUp={finishDrag}
                onPointerCancel={() => setDragging(null)}
                onKeyDown={(event) => movePlacedCard(event, card.id)}
                aria-label={`${card.label}, horizontal ${Math.round(position.x * 100)} percent, vertical ${Math.round(position.y * 100)} percent`}
                aria-description="Use arrow keys to move. Press Delete or Backspace to return this card to the tray."
              >
                <Text type="label" maxLines={2}>
                  {card.label}
                </Text>
              </button>,
            ];
          })}
          {dragging?.preview && !positions.has(dragging.cardId) && (
            <article
              className={`${styles.canvasCard} ${styles.dragPreview}`}
              style={{
                ...positionStyle(dragging.preview.x, dragging.preview.y),
                zIndex: sortedCards.length + 1,
              }}
              aria-hidden="true"
            >
              <Text type="label" maxLines={2}>
                {sortedCards.find((card) => card.id === dragging.cardId)?.label}
              </Text>
            </article>
          )}
        </section>
      </AstryxCard>

      <HStack gap={3} hAlign="between" vAlign="center" wrap="wrap">
        <Text
          type="supporting"
          color={saveStatus === "saved" ? "secondary" : "primary"}
        >
          {saveStatus === "saving"
            ? "Saving changes…"
            : saveStatus === "saved"
              ? "All changes saved"
              : "Changes save automatically"}
        </Text>
        <Button
          label={completionLabel}
          variant="primary"
          isDisabled={!allPlaced || saveStatus === "error"}
          isLoading={isCompleting}
          onClick={() => void completeSet()}
        />
      </HStack>
    </VStack>
  );
}
