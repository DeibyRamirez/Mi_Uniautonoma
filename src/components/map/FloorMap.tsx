"use client";

import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { LocateFixed, Minus, Plus } from "lucide-react";
import {
  type Bounds,
  type FloorLayout,
  type MapNode,
  type MapPlace,
  type Rect,
  type RouteResult,
} from "@/lib/campus-map";
import { cn } from "@/lib/utils";

interface FloorMapProps {
  layout: FloorLayout;
  route: RouteResult;
}

const COLORS = {
  corridor: "var(--color-lavender-strong)",
  roomFill: "var(--color-lavender)",
  roomStroke: "var(--color-brand-purple)",
  originFill: "var(--color-lavender-strong)",
  originStroke: "var(--color-brand-purple)",
  destFill: "var(--color-peach-strong)",
  destStroke: "var(--color-brand-orange)",
  route: "var(--color-brand-purple)",
  ink: "var(--color-ink)",
  purple: "var(--color-brand-purple)",
  orange: "var(--color-brand-orange)",
  orangeDark: "var(--color-brand-orange-dark)",
  peach: "var(--color-peach)",
  white: "#ffffff",
};

const ZOOM_LEVELS = [0.6, 0.8, 1, 1.75, 2.5, 3] as const;
/** Tamaño mínimo en pantalla para mostrar la etiqueta dentro del salón. */
const INITIAL_ZOOM = 0.7;

const MIN_SCREEN_FONT = 0.8;

function widenBounds(bounds: Bounds, padding: number): Bounds {
  return {
    minX: bounds.minX - padding,
    minY: bounds.minY - padding,
    maxX: bounds.maxX + padding,
    maxY: bounds.maxY + padding,
  };
}

function boundsOfRect([x1, y1, x2, y2]: Rect): Bounds {
  return { minX: x1, minY: y1, maxX: x2, maxY: y2 };
}

function unionBounds(a: Bounds, b: Bounds): Bounds {
  return {
    minX: Math.min(a.minX, b.minX),
    minY: Math.min(a.minY, b.minY),
    maxX: Math.max(a.maxX, b.maxX),
    maxY: Math.max(a.maxY, b.maxY),
  };
}

function boundsOfNodes(nodes: MapNode[]): Bounds | null {
  if (nodes.length === 0) return null;
  let bounds: Bounds = {
    minX: nodes[0].x,
    minY: nodes[0].y,
    maxX: nodes[0].x,
    maxY: nodes[0].y,
  };
  for (const node of nodes.slice(1)) {
    bounds = unionBounds(bounds, {
      minX: node.x,
      minY: node.y,
      maxX: node.x,
      maxY: node.y,
    });
  }
  return bounds;
}

interface BaseView {
  centerX: number;
  centerY: number;
  width: number;
  height: number;
  /** Zona por la que se permite desplazar el mapa. */
  area: Bounds;
}

function clampCenter(
  value: number,
  viewSize: number,
  areaMin: number,
  areaMax: number,
): number {
  const areaSize = areaMax - areaMin;
  if (viewSize >= areaSize) return areaMin + areaSize / 2;
  const half = viewSize / 2;
  return Math.min(Math.max(value, areaMin + half), areaMax - half);
}

function clampPoint(
  point: [number, number],
  width: number,
  height: number,
  area: Bounds,
): [number, number] {
  return [
    clampCenter(point[0], width, area.minX, area.maxX),
    clampCenter(point[1], height, area.minY, area.maxY),
  ];
}

function computeBaseView(
  layout: FloorLayout,
  route: RouteResult,
  aspect: number,
  compact: boolean,
): BaseView {
  const safeAspect = aspect > 0.2 && Number.isFinite(aspect) ? aspect : 1.25;
  const floorNodes = route.nodes.filter((node) => node.floor === layout.floor);

  let focus = boundsOfNodes(floorNodes);
  const relevantPlaces: MapPlace[] = [route.origin, route.destination].filter(
    (place) => place.floor === layout.floor,
  );
  for (const place of relevantPlaces) {
    focus = focus
      ? unionBounds(focus, boundsOfRect(place.rect))
      : boundsOfRect(place.rect);
  }

  const area = widenBounds(
    focus ? unionBounds(layout.bounds, focus) : layout.bounds,
    90,
  );

  if (!focus) {
    const contentWidth = layout.bounds.maxX - layout.bounds.minX + 30;
    let width = contentWidth;
    let height = width / safeAspect;
    const contentHeight = layout.bounds.maxY - layout.bounds.minY + 30;
    if (height < contentHeight) {
      height = contentHeight;
      width = height * safeAspect;
    }
    return {
      centerX: (layout.bounds.minX + layout.bounds.maxX) / 2,
      centerY: (layout.bounds.minY + layout.bounds.maxY) / 2,
      width,
      height,
      area,
    };
  }

  const padded = widenBounds(focus, 66);
  const contentWidth = padded.maxX - padded.minX;
  const contentHeight = padded.maxY - padded.minY;
  const minWidth = compact ? 430 : 680;
  let width = Math.max(contentWidth, minWidth);
  let height = width / safeAspect;
  if (height < contentHeight) {
    height = contentHeight;
    width = height * safeAspect;
  }

  const rawCenterX = (padded.minX + padded.maxX) / 2;
  const rawCenterY = (padded.minY + padded.maxY) / 2;
  return {
    centerX: clampCenter(rawCenterX, width, area.minX, area.maxX),
    centerY: clampCenter(rawCenterY, height, area.minY, area.maxY),
    width,
    height,
    area,
  };
}

interface LabelLayout {
  lines: string[];
  fontSize: number;
  lineHeight: number;
}

function fitRoomLabel(name: string, width: number, height: number): LabelLayout {
  const words = name.trim().split(/\s+/);
  const sizes = [17, 15.5, 14, 12.5, 11.5];

  for (const fontSize of sizes) {
    const maxChars = Math.max(4, Math.floor((width - 10) / (fontSize * 0.56)));
    if (words.some((word) => word.length > maxChars)) continue;

    const lines: string[] = [];
    let current = "";
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (candidate.length <= maxChars) {
        current = candidate;
      } else {
        if (current) lines.push(current);
        current = word;
      }
    }
    if (current) lines.push(current);

    const lineHeight = fontSize * 1.08;
    const maxLines = Math.max(1, Math.floor((height - 8) / lineHeight));
    if (lines.length <= Math.min(maxLines, 3)) {
      return { lines, fontSize, lineHeight };
    }
  }

  return {
    lines: [name],
    fontSize: 10.5,
    lineHeight: 11.5,
  };
}

function wrapCallout(name: string, maxChars = 14): string[] {
  const words = name.trim().split(/\s+/);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxChars) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines.length ? lines : [name];
}

export default function FloorMap({ layout, route }: FloorMapProps) {
  const titleId = useId();
  const svgRef = useRef<SVGSVGElement>(null);
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    center: [number, number];
  } | null>(null);
  const [box, setBox] = useState({ width: 0, height: 0 });
  const [zoom, setZoom] = useState(INITIAL_ZOOM);
  const [center, setCenter] = useState<[number, number] | null>(null);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const update = () => {
      const rect = svg.getBoundingClientRect();
      setBox((previous) =>
        Math.abs(previous.width - rect.width) < 0.5 &&
        Math.abs(previous.height - rect.height) < 0.5
          ? previous
          : { width: rect.width, height: rect.height },
      );
    };
    update();
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", update);
      return () => window.removeEventListener("resize", update);
    }
    const observer = new ResizeObserver(update);
    observer.observe(svg);
    return () => observer.disconnect();
  }, []);

  const aspect = box.width > 0 && box.height > 0 ? box.width / box.height : 1.25;
  const compact = box.width === 0 || box.width < 520;
  const base = useMemo(
    () => computeBaseView(layout, route, aspect, compact),
    [layout, route, aspect, compact],
  );
  const viewWidth = base.width / zoom;
  const viewHeight = base.height / zoom;
  const currentCenter = clampPoint(
    center ?? [base.centerX, base.centerY],
    viewWidth,
    viewHeight,
    base.area,
  );
  const viewBox = `${currentCenter[0] - viewWidth / 2} ${currentCenter[1] - viewHeight / 2} ${viewWidth} ${viewHeight}`;
  const screenScale =
    box.width > 0 && box.height > 0
      ? Math.min(box.width / viewWidth, box.height / viewHeight)
      : 1;
  const px = (screenPx: number) => screenPx / screenScale;
  const vbX = currentCenter[0] - viewWidth / 2;

  const floorNodes = route.nodes.filter((node) => node.floor === layout.floor);
  const routePoints = floorNodes.map((node) => `${node.x},${node.y}`).join(" ");
  const hasRouteOnFloor = floorNodes.length > 0;

  const stairMarkers = useMemo(() => {
    const markers: Array<{
      key: string;
      x: number;
      y: number;
      up: boolean;
      toFloor: number;
      arrives: boolean;
    }> = [];
    const seen = new Set<string>();
    route.nodes.forEach((node, index) => {
      if (node.floor !== layout.floor) return;
      const previous = route.nodes[index - 1];
      const next = route.nodes[index + 1];
      const leavesFloor = Boolean(next && next.floor !== node.floor);
      const arrivesFloor = Boolean(previous && previous.floor !== node.floor);
      if (!leavesFloor && !arrivesFloor) return;
      if (seen.has(node.key)) return;
      seen.add(node.key);
      if (leavesFloor) {
        markers.push({
          key: `stair-${node.key}`,
          x: node.x,
          y: node.y,
          up: next!.floor > node.floor,
          toFloor: next!.floor,
          arrives: false,
        });
      } else {
        markers.push({
          key: `stair-${node.key}`,
          x: node.x,
          y: node.y,
          up: node.floor > previous!.floor,
          toFloor: previous!.floor,
          arrives: true,
        });
      }
    });
    return markers;
  }, [layout.floor, route.nodes]);

  const zoomIndex = (() => {
    let closest = 0;
    for (let i = 0; i < ZOOM_LEVELS.length; i += 1) {
      if (
        Math.abs(ZOOM_LEVELS[i] - zoom) <
        Math.abs(ZOOM_LEVELS[closest] - zoom)
      ) {
        closest = i;
      }
    }
    return closest;
  })();

  const changeZoom = (direction: 1 | -1) => {
    const nextIndex = Math.min(
      ZOOM_LEVELS.length - 1,
      Math.max(0, zoomIndex + direction),
    );
    const nextZoom = ZOOM_LEVELS[nextIndex];
    if (nextZoom === zoom) return;
    const nextWidth = base.width / nextZoom;
    const nextHeight = base.height / nextZoom;
    setZoom(nextZoom);
    setCenter(clampPoint(currentCenter, nextWidth, nextHeight, base.area));
  };

  const resetView = () => {
    setZoom(INITIAL_ZOOM);
    setCenter(null);
  };

  const handlePointerDown = (event: ReactPointerEvent<SVGSVGElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    const svg = svgRef.current;
    if (!svg) return;
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      center: currentCenter,
    };
    try {
      svg.setPointerCapture(event.pointerId);
    } catch {
      // En navegadores sin captura de puntero el arrastre sigue funcionando.
    }
    setDragging(true);
  };

  const handlePointerMove = (event: ReactPointerEvent<SVGSVGElement>) => {
    const drag = dragRef.current;
    const svg = svgRef.current;
    if (!drag || drag.pointerId !== event.pointerId || !svg) return;
    const rect = svg.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const scale = Math.min(rect.width / viewWidth, rect.height / viewHeight);
    if (!scale || !Number.isFinite(scale)) return;
    const dx = (event.clientX - drag.startX) / scale;
    const dy = (event.clientY - drag.startY) / scale;
    setCenter(
      clampPoint(
        [drag.center[0] - dx, drag.center[1] - dy],
        viewWidth,
        viewHeight,
        base.area,
      ),
    );
  };

  const handlePointerEnd = (event: ReactPointerEvent<SVGSVGElement>) => {
    if (dragRef.current?.pointerId !== event.pointerId) return;
    dragRef.current = null;
    setDragging(false);
    try {
      svgRef.current?.releasePointerCapture(event.pointerId);
    } catch {
      // Sin captura previa no hay nada que liberar.
    }
  };

  const originNode =
    route.origin.floor === layout.floor
      ? floorNodes.find((node) => node.key === route.origin.nodeKey)
      : undefined;
  const hasDistinctDestination =
    route.destination.floor === layout.floor &&
    route.origin.nodeKey !== route.destination.nodeKey;
  const destinationNode = hasDistinctDestination
    ? floorNodes.find((node) => node.key === route.destination.nodeKey)
    : undefined;
  const samePlace = route.samePlace;

  const labelVisible = (place: MapPlace) => {
    const [x1, y1, x2, y2] = place.rect;
    const label = fitRoomLabel(place.name, x2 - x1, y2 - y1);
    return label.fontSize * screenScale >= MIN_SCREEN_FONT;
  };
  const originLabelVisible = labelVisible(route.origin);
  const destinationLabelVisible = labelVisible(route.destination);
  const anyLabelHidden = layout.places.some((place) => !labelVisible(place));

  const callout = (
    node: MapNode,
    name: string,
    tone: "origin" | "destination",
  ) => {
    const lines = wrapCallout(name);
    const fontSize = px(10.5);
    const lineHeight = fontSize * 1.12;
    const markerRadius = px(14);
    const isOrigin = tone === "origin";
    const anchorX = Math.min(
      Math.max(node.x, vbX + viewWidth * 0.16),
      vbX + viewWidth * 0.84,
    );
    const baseY = isOrigin
      ? node.y - markerRadius - px(9)
      : node.y + markerRadius + px(9);
    const firstY = isOrigin
      ? baseY - (lines.length - 1) * lineHeight
      : baseY + fontSize * 0.8;
    return (
      <text
        key={`callout-${tone}`}
        x={anchorX}
        y={firstY}
        textAnchor="middle"
        dominantBaseline="central"
        fontSize={fontSize}
        fontWeight={700}
        fill={isOrigin ? COLORS.purple : COLORS.orangeDark}
        stroke={COLORS.white}
        strokeWidth={px(3)}
        strokeLinejoin="round"
        paintOrder="stroke"
        style={{ pointerEvents: "none" }}
      >
        {lines.map((line, index) => (
          <tspan
            key={line + index}
            x={anchorX}
            dy={index === 0 ? 0 : lineHeight}
          >
            {line}
          </tspan>
        ))}
      </text>
    );
  };

  return (
    <div>
      <div className="relative overflow-hidden rounded-[18px] border border-line bg-white">
        <svg
          ref={svgRef}
          viewBox={viewBox}
          preserveAspectRatio="xMidYMid meet"
          role="img"
          aria-labelledby={titleId}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerEnd}
          onPointerCancel={handlePointerEnd}
          className={cn(
            "h-[250px] w-full touch-none select-none sm:h-[350px] lg:h-[520px]",
            dragging ? "cursor-grabbing" : "cursor-grab",
          )}
        >
          <title id={titleId}>{`Plano del piso ${layout.floor}`}</title>
          <desc>
            {samePlace
              ? `Ubicación de ${route.destination.name}.`
              : hasRouteOnFloor
                ? `Recorrido desde ${route.origin.name} hasta ${route.destination.name} en el piso ${layout.floor}.`
                : `Plano del piso ${layout.floor}, sin tramo del recorrido.`}
          </desc>

          {/* Pasillos de fondo */}
          <g aria-hidden="true">
            {layout.corridors.map((points, index) => (
              <polyline
                key={index}
                points={points.map(([x, y]) => `${x},${y}`).join(" ")}
                fill="none"
                stroke={COLORS.corridor}
                strokeWidth={14}
                strokeLinecap="round"
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
              />
            ))}
          </g>

          {/* Habitaciones */}
          <g>
            {layout.places.map((place) => {
              const [x1, y1, x2, y2] = place.rect;
              const isDestination = place.id === route.destination.id;
              const isOrigin = place.id === route.origin.id && !isDestination;
              const width = x2 - x1;
              const height = y2 - y1;
              const label = fitRoomLabel(place.name, width, height);
              const showLabel =
                label.fontSize * screenScale >= MIN_SCREEN_FONT;
              const centerX = (x1 + x2) / 2;
              const centerY = (y1 + y2) / 2;
              const firstLineY =
                centerY - ((label.lines.length - 1) * label.lineHeight) / 2;

              return (
                <g key={place.id}>
                  <title>{place.name}</title>
                  <rect
                    x={x1}
                    y={y1}
                    width={width}
                    height={height}
                    rx={10}
                    fill={
                      isDestination
                        ? COLORS.destFill
                        : isOrigin
                          ? COLORS.originFill
                          : COLORS.roomFill
                    }
                    stroke={
                      isDestination
                        ? COLORS.destStroke
                        : isOrigin
                          ? COLORS.originStroke
                          : COLORS.roomStroke
                    }
                    strokeOpacity={isDestination || isOrigin ? 1 : 0.2}
                    strokeWidth={isDestination ? 2.5 : isOrigin ? 2 : 1.5}
                    vectorEffect="non-scaling-stroke"
                  />
                  {showLabel ? (
                    <text
                      x={centerX}
                      y={firstLineY}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize={label.fontSize}
                      fontWeight={isDestination ? 700 : 600}
                      fill={isDestination ? COLORS.orangeDark : COLORS.ink}
                      style={{ pointerEvents: "none" }}
                    >
                      {label.lines.map((line, index) => (
                        <tspan
                          key={line + index}
                          x={centerX}
                          dy={index === 0 ? 0 : label.lineHeight}
                        >
                          {line}
                        </tspan>
                      ))}
                    </text>
                  ) : null}
                </g>
              );
            })}
          </g>

          {/* Ruta del piso actual */}
          {floorNodes.length > 1 ? (
            <g aria-hidden="true">
              <polyline
                points={routePoints}
                fill="none"
                stroke={COLORS.white}
                strokeWidth={9}
                strokeLinecap="round"
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
              />
              <polyline
                points={routePoints}
                fill="none"
                stroke={COLORS.route}
                strokeWidth={5}
                strokeLinecap="round"
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
              />
            </g>
          ) : null}

          {/* Escaleras por las que pasa la ruta */}
          {stairMarkers.map((marker) => (
            <g
              key={marker.key}
              transform={`translate(${marker.x} ${marker.y})`}
            >
              <title>
                {marker.arrives
                  ? `Escaleras desde el piso ${marker.toFloor}`
                  : `Escaleras al piso ${marker.toFloor}`}
              </title>
              <circle
                r={px(12.5)}
                fill={COLORS.peach}
                stroke={COLORS.orange}
                strokeWidth={2.2}
                vectorEffect="non-scaling-stroke"
              />
              <text
                y={px(0.5)}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize={px(14)}
                fontWeight={700}
                fill={COLORS.orangeDark}
                style={{ pointerEvents: "none" }}
              >
                {marker.up ? "↑" : "↓"}
              </text>
            </g>
          ))}

          {/* Marcador de origen */}
          {originNode ? (
            <g transform={`translate(${originNode.x} ${originNode.y})`}>
              <title>{`Origen: ${route.origin.name}`}</title>
              <circle
                r={px(14)}
                fill={COLORS.purple}
                stroke={COLORS.white}
                strokeWidth={2.5}
                vectorEffect="non-scaling-stroke"
              />
              <text
                y={px(0.5)}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize={px(12.5)}
                fontWeight={800}
                fill={COLORS.white}
                style={{ pointerEvents: "none" }}
              >
                A
              </text>
            </g>
          ) : null}

          {/* Marcador de destino */}
          {destinationNode ? (
            <g
              transform={`translate(${destinationNode.x} ${destinationNode.y})`}
            >
              <title>{`Destino: ${route.destination.name}`}</title>
              <circle
                r={px(14)}
                fill={COLORS.orange}
                stroke={COLORS.white}
                strokeWidth={2.5}
                vectorEffect="non-scaling-stroke"
              />
              <text
                y={px(0.5)}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize={px(12.5)}
                fontWeight={800}
                fill={COLORS.white}
                style={{ pointerEvents: "none" }}
              >
                B
              </text>
            </g>
          ) : null}

          {/* Nombres visibles cuando la etiqueta del salón se oculta por zoom */}
          {originNode && !originLabelVisible
            ? callout(originNode, route.origin.name, "origin")
            : null}
          {destinationNode && !destinationLabelVisible
            ? callout(destinationNode, route.destination.name, "destination")
            : null}
        </svg>

        {!hasRouteOnFloor ? (
          <span className="pointer-events-none absolute left-3 top-3 rounded-full border border-line bg-white/95 px-3 py-1.5 text-[10.5px] font-semibold text-muted shadow-sm">
            Sin recorrido en este piso
          </span>
        ) : null}
      </div>

      <div className="mt-2 flex items-center justify-between gap-3">
        <span className="text-[10.5px] font-medium text-muted">
          Vista {Math.round(zoom * 100)}%
          {anyLabelHidden ? " · acerca para ver los nombres" : ""}
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => changeZoom(1)}
            disabled={zoomIndex >= ZOOM_LEVELS.length - 1}
            aria-label="Acercar mapa"
            className="grid h-10 w-10 place-items-center rounded-[12px] border border-line bg-white text-brand-purple shadow-[0_4px_12px_rgba(59,30,138,0.08)] transition hover:bg-lavender disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Plus size={17} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => changeZoom(-1)}
            disabled={zoomIndex <= 0}
            aria-label="Alejar mapa"
            className="grid h-10 w-10 place-items-center rounded-[12px] border border-line bg-white text-brand-purple shadow-[0_4px_12px_rgba(59,30,138,0.08)] transition hover:bg-lavender disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Minus size={17} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={resetView}
            aria-label="Centrar recorrido"
            className="grid h-10 w-10 place-items-center rounded-[12px] border border-line bg-white text-brand-purple shadow-[0_4px_12px_rgba(59,30,138,0.08)] transition hover:bg-lavender"
          >
            <LocateFixed size={17} aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
