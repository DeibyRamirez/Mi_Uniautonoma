import type { Metadata } from "next";
import { campusMap } from "@/lib/campus-map";
import MapaView from "./MapaView";

export const metadata: Metadata = {
  title: "Mapa",
};

type MapaPageProps = {
  searchParams: Promise<{
    origen?: string | string[];
    destino?: string | string[];
  }>;
};

function firstValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function MapaPage({ searchParams }: MapaPageProps) {
  const params = await searchParams;
  const origin =
    campusMap.resolvePlaceId(firstValue(params.origen)) ??
    campusMap.getPlace(campusMap.defaultOriginId)!;
  const destination =
    campusMap.resolvePlaceId(firstValue(params.destino)) ??
    campusMap.getPlace(campusMap.defaultDestinationId)!;

  return (
    <MapaView
      initialOriginId={origin.id}
      initialDestinationId={destination.id}
    />
  );
}
