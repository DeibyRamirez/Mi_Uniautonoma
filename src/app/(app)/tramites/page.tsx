import type { Metadata } from "next";
import TramitesView from "./TramitesView";

export const metadata: Metadata = {
  title: "Trámites",
};

export default function TramitesPage() {
  return <TramitesView />;
}
