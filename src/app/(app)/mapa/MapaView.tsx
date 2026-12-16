"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronDown,
  ChevronRight,
  Flag,
  Info,
  MapPin,
  Navigation,
  type LucideIcon,
} from "lucide-react";
import FloorMap from "@/components/map/FloorMap";
import {
  PENDING_NOTE,
  campusMap,
  type FloorLayout,
} from "@/lib/campus-map";
import { cn } from "@/lib/utils";

interface MapaViewProps {
  initialOriginId: string;
  initialDestinationId: string;
}

interface PlaceSelectProps {
  id: string;
  label: string;
  badge: "A" | "B";
  tone: "origin" | "destination";
  value: string;
  selectedFloor: number;
  floors: FloorLayout[];
  onChange: (value: string) => void;
}

function PlaceSelect({
  id,
  label,
  badge,
  tone,
  value,
  selectedFloor,
  floors,
  onChange,
}: PlaceSelectProps) {
  return (
    <label htmlFor={id} className="block min-w-0">
      <span className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-2 text-[11.5px] font-semibold text-ink">
          <span
            aria-hidden="true"
            className={cn(
              "grid h-5 w-5 place-items-center rounded-full text-[10px] font-bold text-white",
              tone === "origin" ? "bg-brand-purple" : "bg-brand-orange",
            )}
          >
            {badge}
          </span>
          {label}
        </span>
        <span className="text-[10px] font-medium text-muted">
          Piso {selectedFloor}
        </span>
      </span>
      <span className="relative mt-1.5 block">
        <select
          id={id}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="form-input appearance-none pr-10 text-[12.5px] font-medium"
        >
          {floors.map((floor) => (
            <optgroup key={floor.floor} label={`Piso ${floor.floor}`}>
              {floor.places.map((place) => (
                <option key={place.id} value={place.id}>
                  {place.name}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
        <ChevronDown
          size={16}
          aria-hidden="true"
          className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted"
        />
      </span>
    </label>
  );
}

export default function MapaView({
  initialOriginId,
  initialDestinationId,
}: MapaViewProps) {
  const [originId, setOriginId] = useState(initialOriginId);
  const [destinationId, setDestinationId] = useState(initialDestinationId);
  const [activeFloor, setActiveFloor] = useState(
    () => campusMap.getPlace(initialOriginId)?.floor ?? 1,
  );

  const route = useMemo(
    () => campusMap.findRoute(originId, destinationId),
    [originId, destinationId],
  );
  const { origin, destination } = route;
  const activeLayout =
    campusMap.floors.find((floor) => floor.floor === activeFloor) ??
    campusMap.floors[0];
  const destinationOnActiveFloor = destination.floor === activeFloor;
  const originOnActiveFloor = origin.floor === activeFloor;

  useEffect(() => {
    const params = new URLSearchParams({
      origen: originId,
      destino: destinationId,
    });
    window.history.replaceState(null, "", `/mapa?${params.toString()}`);
  }, [originId, destinationId]);

  const handleOriginChange = (id: string) => {
    const place = campusMap.getPlace(id);
    if (!place) return;
    setOriginId(id);
    setActiveFloor(place.floor);
  };

  const handleDestinationChange = (id: string) => {
    const place = campusMap.getPlace(id);
    if (!place) return;
    setDestinationId(id);
  };

  const swapPlaces = () => {
    const nextOrigin = destinationId;
    const nextDestination = originId;
    setOriginId(nextOrigin);
    setDestinationId(nextDestination);
    const place = campusMap.getPlace(nextOrigin);
    if (place) setActiveFloor(place.floor);
  };

  const floorLabel =
    origin.floor === destination.floor
      ? `Piso ${origin.floor}`
      : `Piso ${origin.floor} → Piso ${destination.floor}`;

  return (
    <div className="screen lg:pb-10">
      <header className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-[26px] font-bold leading-tight tracking-[-0.02em] text-ink">
            Mapa
          </h1>
          <p className="mt-0.5 text-[11.5px] text-muted">
            Encuentra tu ruta dentro de la sede principal.
          </p>
        </div>
        <span
          aria-hidden="true"
          className="round-btn pointer-events-none text-muted"
        >
          <Navigation size={17} />
        </span>
      </header>

      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start lg:gap-6">
        <div className="min-w-0 space-y-4">
          {/* Selector de origen y destino */}
          <section
            aria-labelledby="route-picker-title"
            className="card rounded-[22px] p-4 lg:p-5"
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2
                  id="route-picker-title"
                  className="text-[15px] font-bold tracking-[-0.01em] text-ink"
                >
                  ¿A dónde vas?
                </h2>
                <p className="mt-0.5 text-[11px] leading-snug text-muted">
                  Elige tu punto de partida y tu destino.
                </p>
              </div>
              <span className="pill pill-lavender">Ruta interna</span>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:items-end">
              <PlaceSelect
                id="mapa-origen"
                label="Estoy en"
                badge="A"
                tone="origin"
                value={originId}
                selectedFloor={origin.floor}
                floors={campusMap.floors}
                onChange={handleOriginChange}
              />
              <button
                type="button"
                onClick={swapPlaces}
                aria-label="Intercambiar origen y destino"
                className="round-btn h-11 w-11 justify-self-end text-brand-purple sm:mb-[2px] sm:justify-self-center"
              >
                <ArrowUpDown size={17} aria-hidden="true" />
              </button>
              <PlaceSelect
                id="mapa-destino"
                label="Voy a"
                badge="B"
                tone="destination"
                value={destinationId}
                selectedFloor={destination.floor}
                floors={campusMap.floors}
                onChange={handleDestinationChange}
              />
            </div>

            <p className="mt-3 flex items-start gap-2 rounded-[12px] bg-lavender px-3 py-2.5 text-[10.5px] leading-[1.5] text-muted">
              <Info
                size={14}
                className="mt-0.5 shrink-0 text-brand-purple"
                aria-hidden="true"
              />
              <span>{PENDING_NOTE}</span>
            </p>
          </section>

          {/* Plano del piso activo */}
          <section
            aria-labelledby="map-title"
            className="card rounded-[22px] p-4 lg:p-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <h2
                  id="map-title"
                  className="text-[15px] font-bold tracking-[-0.01em] text-ink"
                >
                  Plano del piso {activeFloor}
                </h2>
                <p className="mt-0.5 text-[11px] text-muted">
                  Arrastra para mover y usa los botones para acercar.
                </p>
              </div>

              {!destinationOnActiveFloor ? (
                <button
                  type="button"
                  onClick={() => setActiveFloor(destination.floor)}
                  className="btn btn-primary h-10 w-auto rounded-[12px] px-4 text-[11.5px]"
                >
                  <Flag size={14} aria-hidden="true" />
                  Ver llegada · Piso {destination.floor}
                </button>
              ) : !originOnActiveFloor ? (
                <button
                  type="button"
                  onClick={() => setActiveFloor(origin.floor)}
                  className="btn btn-secondary h-10 w-auto rounded-[12px] px-4 text-[11.5px]"
                >
                  <MapPin size={14} aria-hidden="true" />
                  Ver origen · Piso {origin.floor}
                </button>
              ) : null}
            </div>

            <div
              role="group"
              aria-label="Seleccionar piso"
              className="mt-3 grid grid-cols-6 gap-1.5"
            >
              {campusMap.floors.map((floor) => {
                const isActive = floor.floor === activeFloor;
                const inRoute = route.floors.includes(floor.floor);
                return (
                  <button
                    key={floor.floor}
                    type="button"
                    onClick={() => setActiveFloor(floor.floor)}
                    aria-pressed={isActive}
                    aria-label={`Piso ${floor.floor}${inRoute ? " (en la ruta)" : ""}`}
                    className={cn(
                      "relative h-11 rounded-[12px] text-[10px] font-semibold transition sm:text-[11px]",
                      isActive
                        ? "bg-brand-purple text-white shadow-[0_6px_14px_rgba(59,30,138,0.22)]"
                        : "bg-lavender text-brand-purple hover:bg-lavender-strong",
                    )}
                  >
                    Piso {floor.floor}
                    {inRoute ? (
                      <span
                        aria-hidden="true"
                        className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-brand-orange"
                      />
                    ) : null}
                  </button>
                );
              })}
            </div>

            <div className="mt-3">
              <FloorMap
                key={`${activeFloor}-${originId}-${destinationId}`}
                layout={activeLayout}
                route={route}
              />
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-[10.5px] text-muted">
              <span className="inline-flex items-center gap-1.5">
                <span className="grid h-5 w-5 place-items-center rounded-full bg-brand-purple text-[9px] font-bold text-white">
                  A
                </span>
                Origen
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="grid h-5 w-5 place-items-center rounded-full bg-brand-orange text-[9px] font-bold text-white">
                  B
                </span>
                Destino
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-1 w-5 rounded-full bg-brand-purple" />
                Ruta
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="ring-brand-orange/40 grid h-5 w-5 place-items-center rounded-full bg-peach text-[11px] font-bold text-brand-orange-dark ring-1">
                  ↑
                </span>
                Escaleras
              </span>
            </div>
          </section>
        </div>

        {/* Indicaciones */}
        <aside
          aria-labelledby="steps-title"
          className="card rounded-[22px] p-4 lg:sticky lg:top-6 lg:p-5"
        >
          <div className="flex items-center gap-3">
            <span className="icon-tile">
              <Navigation size={17} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2
                id="steps-title"
                className="text-[15px] font-bold tracking-[-0.01em] text-ink"
              >
                Indicaciones
              </h2>
              <p className="mt-0.5 text-[11px] text-muted">
                {floorLabel}
              </p>
            </div>
            <span className="pill pill-peach ml-auto">
              {route.steps.length}{" "}
              {route.steps.length === 1 ? "paso" : "pasos"}
            </span>
          </div>

          <div className="mt-4 rounded-[16px] bg-lavender p-3">
            <div className="flex items-center gap-2.5">
              <span
                aria-hidden="true"
                className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand-purple text-[10px] font-bold text-white"
              >
                A
              </span>
              <p className="min-w-0 flex-1 truncate text-[12px] font-semibold text-ink">
                {origin.name}
              </p>
              <span className="text-[10px] text-muted">Piso {origin.floor}</span>
            </div>
            <div className="my-2 ml-3 h-3 w-px border-l border-dashed border-brand-purple/30" />
            <div className="flex items-center gap-2.5">
              <span
                aria-hidden="true"
                className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand-orange text-[10px] font-bold text-white"
              >
                B
              </span>
              <p className="min-w-0 flex-1 truncate text-[12px] font-semibold text-ink">
                {destination.name}
              </p>
              <span className="text-[10px] text-muted">
                Piso {destination.floor}
              </span>
            </div>
          </div>

          <ol
            aria-live="polite"
            aria-label="Pasos del recorrido"
            className="mt-4 space-y-2"
          >
            {route.steps.map((step, index) => {
              if (step.kind === "stairs") {
                const StairIcon: LucideIcon = step.text.startsWith("Sube")
                  ? ArrowUp
                  : ArrowDown;
                return (
                  <li key={`${step.kind}-${index}`}>
                    <button
                      type="button"
                      onClick={() => setActiveFloor(step.floor)}
                      className="hover:bg-peach-strong/70 flex w-full items-start gap-3 rounded-[14px] bg-peach p-3 text-left transition active:scale-[0.995]"
                    >
                      <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-white text-brand-orange">
                        <StairIcon size={14} aria-hidden="true" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[12.5px] font-semibold leading-[1.45] text-brand-orange-dark">
                          {step.text}
                        </span>
                        <span className="mt-1 inline-flex items-center gap-1 text-[10px] font-semibold text-brand-orange-dark/80">
                          Toca para ver el piso {step.floor}
                          <ChevronRight size={11} aria-hidden="true" />
                        </span>
                      </span>
                    </button>
                  </li>
                );
              }

              if (step.kind === "arrive") {
                return (
                  <li key={`${step.kind}-${index}`}>
                    <div className="flex items-start gap-3 rounded-[14px] bg-success-bg p-3 text-success-text">
                      <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-white">
                        <Flag size={14} aria-hidden="true" />
                      </span>
                      <p className="pt-0.5 text-[12.5px] font-semibold leading-[1.45]">
                        {step.text}
                      </p>
                    </div>
                  </li>
                );
              }

              return (
                <li key={`${step.kind}-${index}`}>
                  <div className="flex items-start gap-3 rounded-[14px] border border-line bg-white p-3">
                    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-lavender-strong text-[11px] font-bold text-brand-purple">
                      {index + 1}
                    </span>
                    <p className="pt-0.5 text-[12.5px] leading-[1.5] text-ink">
                      {step.text}
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>

          <p className="mt-4 text-[10.5px] leading-[1.55] text-muted">
            El recorrido es una guía interna de la sede. Confirma el salón y la
            ubicación con tu horario oficial.
          </p>
        </aside>
      </div>
    </div>
  );
}
