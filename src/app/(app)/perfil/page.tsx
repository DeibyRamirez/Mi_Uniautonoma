import type { Metadata } from "next";
import Link from "next/link";
import { Info, LogOut } from "lucide-react";
import { InstallAppButton } from "@/components/pwa/PwaInstall";
import { requireUser } from "@/lib/auth";
import { getInitials } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Perfil",
};

export default async function PerfilPage() {
  const user = await requireUser();
  const initials = getInitials(user.name);

  return (
    <div className="screen lg:pb-10">
      <div className="lg:mx-auto lg:max-w-2xl">
      <header>
        <h1 className="text-[26px] font-bold leading-tight tracking-[-0.02em] text-ink">
          Perfil
        </h1>
        <p className="mt-0.5 text-[11.5px] text-muted">
          Tu cuenta en Mi Uniautónoma.
        </p>
      </header>

      <section className="card mt-5 flex flex-col items-center rounded-[22px] px-5 pb-5 pt-6 text-center">
        <span className="grid h-[68px] w-[68px] place-items-center rounded-full bg-brand-orange text-[22px] font-bold leading-none text-white shadow-[0_10px_22px_rgba(242,84,45,0.28)]">
          {initials}
        </span>
        <h2 className="mt-3 text-[17px] font-bold leading-tight tracking-[-0.01em] text-ink">
          {user.name}
        </h2>
        <p className="mt-1 break-all text-[11.5px] text-muted">{user.email}</p>
        <div className="mt-3 flex flex-wrap justify-center gap-2">
          <span className="pill pill-peach">Sesión activa</span>
          {user.roles.map((role) => (
            <span key={role} className="pill pill-lavender">{role}</span>
          ))}
        </div>
      </section>

      <section className="card mt-4 space-y-3 p-4">
        <InstallAppButton />
        <form action="/api/auth/logout" method="post">
          <button
            type="submit"
            className="btn btn-secondary w-full justify-between text-[13px] text-brand-orange-dark"
          >
            <span className="flex items-center gap-2.5">
              <LogOut size={17} aria-hidden="true" />
              Cerrar sesión
            </span>
          </button>
        </form>
      </section>

      <div className="mt-4 flex items-start gap-2.5 rounded-[18px] bg-lavender px-3.5 py-3.5 text-[11.5px] leading-[1.6] text-muted">
        <Info
          size={15}
          className="mt-0.5 shrink-0 text-brand-purple"
          aria-hidden="true"
        />
        <p>
          <strong className="font-semibold text-ink">Tu cuenta:</strong> el
          acceso y los roles son asignados por la Universidad. Si necesitas
          actualizar tus datos o credenciales, comunícate con la oficina de
          admisiones.
        </p>
      </div>

      <Link href="/" className="btn btn-secondary mt-5">
        Volver a Hoy
      </Link>
      </div>
    </div>
  );
}
