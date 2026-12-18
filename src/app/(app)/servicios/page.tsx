import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import ServicesDirectory from "./ServicesDirectory";

export const metadata: Metadata = {
  title: "Servicios",
};

export default async function ServiciosPage() {
  const user = await requireUser();

  return <ServicesDirectory userEmail={user.email} />;
}