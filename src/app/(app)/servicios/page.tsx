import type { Metadata } from "next";
import ServicesDirectory from "./ServicesDirectory";

export const metadata: Metadata = {
  title: "Servicios",
};

export default function ServiciosPage() {
  return <ServicesDirectory />;
}
