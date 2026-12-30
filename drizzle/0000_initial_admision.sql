CREATE TYPE "public"."estado_documento" AS ENUM('pendiente', 'aprobado', 'rechazado');--> statement-breakpoint
CREATE TYPE "public"."estado_inscripcion" AS ENUM('borrador', 'enviada', 'en_revision', 'aprobada', 'rechazada');--> statement-breakpoint
CREATE TABLE "documentos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"inscripcion_id" uuid NOT NULL,
	"tipo" varchar(60) NOT NULL,
	"object_key" text NOT NULL,
	"nombre_original" varchar(255) NOT NULL,
	"content_type" varchar(100) NOT NULL,
	"tamano_bytes" integer NOT NULL,
	"sha256" varchar(64) NOT NULL,
	"estado" "estado_documento" DEFAULT 'pendiente' NOT NULL,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "inscripciones" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"nombres" varchar(120),
	"apellidos" varchar(120),
	"correo" varchar(254),
	"sexo_biologico" varchar(32),
	"genero" varchar(32),
	"tipo_documento" varchar(32),
	"numero_documento" varchar(32),
	"fecha_nacimiento" date,
	"lugar_nacimiento_ciudad" varchar(120),
	"lugar_nacimiento_departamento" varchar(120),
	"lugar_nacimiento_pais" varchar(120) DEFAULT 'Colombia',
	"direccion_residencia" varchar(200),
	"ciudad_residencia" varchar(120),
	"telefono_principal" varchar(32),
	"telefono_adicional" varchar(32),
	"parentesco_contacto" varchar(60),
	"requiere_homologacion" boolean DEFAULT false NOT NULL,
	"estado" "estado_inscripcion" DEFAULT 'borrador' NOT NULL,
	"consentimiento_aceptado_en" timestamp with time zone,
	"creada_en" timestamp with time zone DEFAULT now() NOT NULL,
	"actualizada_en" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "documentos" ADD CONSTRAINT "documentos_inscripcion_id_inscripciones_id_fk" FOREIGN KEY ("inscripcion_id") REFERENCES "public"."inscripciones"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "documentos_object_key_idx" ON "documentos" USING btree ("object_key");--> statement-breakpoint
CREATE INDEX "documentos_inscripcion_idx" ON "documentos" USING btree ("inscripcion_id");--> statement-breakpoint
CREATE INDEX "inscripciones_correo_idx" ON "inscripciones" USING btree ("correo");--> statement-breakpoint
CREATE INDEX "inscripciones_documento_idx" ON "inscripciones" USING btree ("tipo_documento","numero_documento");--> statement-breakpoint
CREATE INDEX "inscripciones_estado_idx" ON "inscripciones" USING btree ("estado");