CREATE TYPE "public"."estado_correo" AS ENUM('pendiente', 'enviado', 'error');--> statement-breakpoint
CREATE TABLE "correos_salientes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tipo" varchar(60) NOT NULL,
	"destinatario" varchar(254) NOT NULL,
	"payload" jsonb NOT NULL,
	"estado" "estado_correo" DEFAULT 'pendiente' NOT NULL,
	"intentos" integer DEFAULT 0 NOT NULL,
	"error" text,
	"proveedor_id" varchar(100),
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	"enviado_en" timestamp with time zone,
	"proximo_intento_en" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "inscripciones" ADD COLUMN "revisado_por" uuid;--> statement-breakpoint
ALTER TABLE "inscripciones" ADD COLUMN "revisado_en" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "inscripciones" ADD COLUMN "observaciones_revision" text;--> statement-breakpoint
CREATE INDEX "correos_salientes_pendientes_idx" ON "correos_salientes" USING btree ("estado","proximo_intento_en");--> statement-breakpoint
CREATE INDEX "correos_salientes_creado_idx" ON "correos_salientes" USING btree ("creado_en");--> statement-breakpoint
ALTER TABLE "inscripciones" ADD CONSTRAINT "inscripciones_revisado_por_usuarios_id_fk" FOREIGN KEY ("revisado_por") REFERENCES "public"."usuarios"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "inscripciones_revisado_por_idx" ON "inscripciones" USING btree ("revisado_por");