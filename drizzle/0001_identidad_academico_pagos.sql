CREATE TYPE "public"."estado_curso_matricula" AS ENUM('inscrito', 'retirado');--> statement-breakpoint
CREATE TYPE "public"."estado_estudiante" AS ENUM('activo', 'inactivo', 'egresado', 'retirado');--> statement-breakpoint
CREATE TYPE "public"."estado_matricula" AS ENUM('borrador', 'en_revision', 'confirmada', 'cancelada');--> statement-breakpoint
CREATE TYPE "public"."estado_pago" AS ENUM('pendiente', 'en_verificacion', 'aprobado', 'rechazado', 'anulado', 'expirado');--> statement-breakpoint
CREATE TYPE "public"."estado_periodo" AS ENUM('planificado', 'inscripciones', 'en_curso', 'finalizado');--> statement-breakpoint
CREATE TYPE "public"."estado_usuario" AS ENUM('pendiente_verificacion', 'activo', 'suspendido');--> statement-breakpoint
CREATE TYPE "public"."metodo_auth" AS ENUM('credenciales', 'google_institucional');--> statement-breakpoint
CREATE TABLE "auditoria" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"usuario_id" uuid,
	"accion" varchar(80) NOT NULL,
	"entidad" varchar(60),
	"entidad_id" varchar(80),
	"datos" jsonb,
	"ip_hash" varchar(64),
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cursos" (
	"id" serial PRIMARY KEY NOT NULL,
	"codigo" varchar(24) NOT NULL,
	"nombre" varchar(160) NOT NULL,
	"descripcion" text,
	"creditos" smallint NOT NULL,
	"activo" boolean DEFAULT true NOT NULL,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	"actualizado_en" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "cursos_codigo_unique" UNIQUE("codigo"),
	CONSTRAINT "cursos_creditos_check" CHECK ("cursos"."creditos" > 0)
);
--> statement-breakpoint
CREATE TABLE "estudiantes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"usuario_id" uuid NOT NULL,
	"codigo_estudiante" varchar(30) NOT NULL,
	"programa_id" integer NOT NULL,
	"estado" "estado_estudiante" DEFAULT 'activo' NOT NULL,
	"fecha_ingreso" date,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	"actualizado_en" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "estudiantes_usuario_id_unique" UNIQUE("usuario_id"),
	CONSTRAINT "estudiantes_codigo_estudiante_unique" UNIQUE("codigo_estudiante")
);
--> statement-breakpoint
CREATE TABLE "horarios" (
	"id" serial PRIMARY KEY NOT NULL,
	"seccion_curso_id" integer NOT NULL,
	"dia_semana" smallint NOT NULL,
	"hora_inicio" time NOT NULL,
	"hora_fin" time NOT NULL,
	"aula" varchar(40),
	"sede" varchar(80),
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	"actualizado_en" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "horarios_dia_semana_check" CHECK ("horarios"."dia_semana" BETWEEN 1 AND 7),
	CONSTRAINT "horarios_rango_horas_check" CHECK ("horarios"."hora_fin" > "horarios"."hora_inicio")
);
--> statement-breakpoint
CREATE TABLE "matriculas" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"estudiante_id" uuid NOT NULL,
	"periodo_id" integer NOT NULL,
	"programa_id" integer NOT NULL,
	"estado" "estado_matricula" DEFAULT 'borrador' NOT NULL,
	"fecha_confirmacion" timestamp with time zone,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	"actualizado_en" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "matriculas_cursos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"matricula_id" uuid NOT NULL,
	"seccion_curso_id" integer NOT NULL,
	"estado" "estado_curso_matricula" DEFAULT 'inscrito' NOT NULL,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	"actualizado_en" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "pagos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tipo_pago_id" integer NOT NULL,
	"inscripcion_id" uuid,
	"matricula_id" uuid,
	"usuario_id" uuid NOT NULL,
	"periodo_id" integer NOT NULL,
	"referencia" varchar(40) NOT NULL,
	"monto" numeric(12, 2) NOT NULL,
	"moneda" char(3) DEFAULT 'COP' NOT NULL,
	"estado" "estado_pago" DEFAULT 'pendiente' NOT NULL,
	"proveedor" varchar(60),
	"enlace_pago" text,
	"referencia_externa" varchar(120),
	"pagado_en" timestamp with time zone,
	"confirmado_por" uuid,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	"actualizado_en" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "pagos_referencia_unique" UNIQUE("referencia"),
	CONSTRAINT "pagos_un_solo_destino_check" CHECK (num_nonnulls("pagos"."inscripcion_id", "pagos"."matricula_id") = 1),
	CONSTRAINT "pagos_monto_check" CHECK ("pagos"."monto" >= 0)
);
--> statement-breakpoint
CREATE TABLE "pagos_eventos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"pago_id" uuid NOT NULL,
	"proveedor" varchar(60) NOT NULL,
	"evento_externo_id" varchar(120) NOT NULL,
	"tipo_evento" varchar(80) NOT NULL,
	"payload" jsonb NOT NULL,
	"recibido_en" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "periodos_academicos" (
	"id" serial PRIMARY KEY NOT NULL,
	"codigo" varchar(20) NOT NULL,
	"nombre" varchar(120) NOT NULL,
	"fecha_inicio" date NOT NULL,
	"fecha_fin" date NOT NULL,
	"estado" "estado_periodo" DEFAULT 'planificado' NOT NULL,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	"actualizado_en" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "periodos_academicos_codigo_unique" UNIQUE("codigo"),
	CONSTRAINT "periodos_fechas_check" CHECK ("periodos_academicos"."fecha_fin" > "periodos_academicos"."fecha_inicio")
);
--> statement-breakpoint
CREATE TABLE "programa_cursos" (
	"programa_id" integer NOT NULL,
	"curso_id" integer NOT NULL,
	CONSTRAINT "programa_cursos_programa_id_curso_id_pk" PRIMARY KEY("programa_id","curso_id")
);
--> statement-breakpoint
CREATE TABLE "programas" (
	"id" serial PRIMARY KEY NOT NULL,
	"codigo" varchar(20) NOT NULL,
	"nombre" varchar(160) NOT NULL,
	"facultad" varchar(120),
	"activo" boolean DEFAULT true NOT NULL,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	"actualizado_en" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "programas_codigo_unique" UNIQUE("codigo")
);
--> statement-breakpoint
CREATE TABLE "roles" (
	"id" serial PRIMARY KEY NOT NULL,
	"codigo" varchar(30) NOT NULL,
	"nombre" varchar(80) NOT NULL,
	"descripcion" varchar(255),
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "roles_codigo_unique" UNIQUE("codigo")
);
--> statement-breakpoint
CREATE TABLE "secciones_curso" (
	"id" serial PRIMARY KEY NOT NULL,
	"curso_id" integer NOT NULL,
	"periodo_id" integer NOT NULL,
	"docente_id" uuid,
	"grupo" varchar(10) NOT NULL,
	"cupos_maximos" smallint DEFAULT 0 NOT NULL,
	"activo" boolean DEFAULT true NOT NULL,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	"actualizado_en" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "secciones_cupos_check" CHECK ("secciones_curso"."cupos_maximos" >= 0)
);
--> statement-breakpoint
CREATE TABLE "tarifas_pago" (
	"id" serial PRIMARY KEY NOT NULL,
	"tipo_pago_id" integer NOT NULL,
	"periodo_id" integer NOT NULL,
	"programa_id" integer,
	"monto" numeric(12, 2) NOT NULL,
	"moneda" char(3) DEFAULT 'COP' NOT NULL,
	"vigente_desde" date NOT NULL,
	"vigente_hasta" date,
	"activo" boolean DEFAULT true NOT NULL,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	"actualizado_en" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "tarifas_pago_monto_check" CHECK ("tarifas_pago"."monto" >= 0),
	CONSTRAINT "tarifas_pago_vigencia_check" CHECK ("tarifas_pago"."vigente_hasta" IS NULL OR "tarifas_pago"."vigente_hasta" >= "tarifas_pago"."vigente_desde")
);
--> statement-breakpoint
CREATE TABLE "tipos_pago" (
	"id" serial PRIMARY KEY NOT NULL,
	"codigo" varchar(30) NOT NULL,
	"nombre" varchar(100) NOT NULL,
	"descripcion" varchar(255),
	"activo" boolean DEFAULT true NOT NULL,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	"actualizado_en" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "tipos_pago_codigo_unique" UNIQUE("codigo")
);
--> statement-breakpoint
CREATE TABLE "usuarios" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"correo" varchar(254) NOT NULL,
	"nombres" varchar(120) NOT NULL,
	"apellidos" varchar(120) NOT NULL,
	"telefono" varchar(32),
	"password_hash" text,
	"metodo_auth" "metodo_auth" DEFAULT 'credenciales' NOT NULL,
	"estado" "estado_usuario" DEFAULT 'pendiente_verificacion' NOT NULL,
	"correo_verificado_en" timestamp with time zone,
	"debe_cambiar_password" boolean DEFAULT false NOT NULL,
	"onboarding_aspirante_visto_en" timestamp with time zone,
	"ultimo_acceso_en" timestamp with time zone,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	"actualizado_en" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "usuarios_correo_unique" UNIQUE("correo"),
	CONSTRAINT "usuarios_correo_normalizado_check" CHECK ("usuarios"."correo" = lower(btrim("usuarios"."correo"))),
	CONSTRAINT "usuarios_credenciales_hash_check" CHECK ("usuarios"."metodo_auth" <> 'credenciales' OR "usuarios"."password_hash" IS NOT NULL)
);
--> statement-breakpoint
CREATE TABLE "usuarios_roles" (
	"usuario_id" uuid NOT NULL,
	"rol_id" integer NOT NULL,
	"asignado_en" timestamp with time zone DEFAULT now() NOT NULL,
	"asignado_por" uuid,
	CONSTRAINT "usuarios_roles_usuario_id_rol_id_pk" PRIMARY KEY("usuario_id","rol_id")
);
--> statement-breakpoint
ALTER TABLE "documentos" ADD COLUMN "revisado_por" uuid;--> statement-breakpoint
ALTER TABLE "documentos" ADD COLUMN "revisado_en" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "documentos" ADD COLUMN "motivo_rechazo" varchar(255);--> statement-breakpoint
ALTER TABLE "inscripciones" ADD COLUMN "numero_radicado" varchar(24);--> statement-breakpoint
ALTER TABLE "inscripciones" ADD COLUMN "usuario_id" uuid;--> statement-breakpoint
ALTER TABLE "inscripciones" ADD COLUMN "programa_id" integer;--> statement-breakpoint
ALTER TABLE "inscripciones" ADD COLUMN "periodo_id" integer;--> statement-breakpoint
ALTER TABLE "auditoria" ADD CONSTRAINT "auditoria_usuario_id_usuarios_id_fk" FOREIGN KEY ("usuario_id") REFERENCES "public"."usuarios"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "estudiantes" ADD CONSTRAINT "estudiantes_usuario_id_usuarios_id_fk" FOREIGN KEY ("usuario_id") REFERENCES "public"."usuarios"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "estudiantes" ADD CONSTRAINT "estudiantes_programa_id_programas_id_fk" FOREIGN KEY ("programa_id") REFERENCES "public"."programas"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "horarios" ADD CONSTRAINT "horarios_seccion_curso_id_secciones_curso_id_fk" FOREIGN KEY ("seccion_curso_id") REFERENCES "public"."secciones_curso"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "matriculas" ADD CONSTRAINT "matriculas_estudiante_id_estudiantes_id_fk" FOREIGN KEY ("estudiante_id") REFERENCES "public"."estudiantes"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "matriculas" ADD CONSTRAINT "matriculas_periodo_id_periodos_academicos_id_fk" FOREIGN KEY ("periodo_id") REFERENCES "public"."periodos_academicos"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "matriculas" ADD CONSTRAINT "matriculas_programa_id_programas_id_fk" FOREIGN KEY ("programa_id") REFERENCES "public"."programas"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "matriculas_cursos" ADD CONSTRAINT "matriculas_cursos_matricula_id_matriculas_id_fk" FOREIGN KEY ("matricula_id") REFERENCES "public"."matriculas"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "matriculas_cursos" ADD CONSTRAINT "matriculas_cursos_seccion_curso_id_secciones_curso_id_fk" FOREIGN KEY ("seccion_curso_id") REFERENCES "public"."secciones_curso"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pagos" ADD CONSTRAINT "pagos_tipo_pago_id_tipos_pago_id_fk" FOREIGN KEY ("tipo_pago_id") REFERENCES "public"."tipos_pago"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pagos" ADD CONSTRAINT "pagos_inscripcion_id_inscripciones_id_fk" FOREIGN KEY ("inscripcion_id") REFERENCES "public"."inscripciones"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pagos" ADD CONSTRAINT "pagos_matricula_id_matriculas_id_fk" FOREIGN KEY ("matricula_id") REFERENCES "public"."matriculas"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pagos" ADD CONSTRAINT "pagos_usuario_id_usuarios_id_fk" FOREIGN KEY ("usuario_id") REFERENCES "public"."usuarios"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pagos" ADD CONSTRAINT "pagos_periodo_id_periodos_academicos_id_fk" FOREIGN KEY ("periodo_id") REFERENCES "public"."periodos_academicos"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pagos" ADD CONSTRAINT "pagos_confirmado_por_usuarios_id_fk" FOREIGN KEY ("confirmado_por") REFERENCES "public"."usuarios"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pagos_eventos" ADD CONSTRAINT "pagos_eventos_pago_id_pagos_id_fk" FOREIGN KEY ("pago_id") REFERENCES "public"."pagos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "programa_cursos" ADD CONSTRAINT "programa_cursos_programa_id_programas_id_fk" FOREIGN KEY ("programa_id") REFERENCES "public"."programas"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "programa_cursos" ADD CONSTRAINT "programa_cursos_curso_id_cursos_id_fk" FOREIGN KEY ("curso_id") REFERENCES "public"."cursos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "secciones_curso" ADD CONSTRAINT "secciones_curso_curso_id_cursos_id_fk" FOREIGN KEY ("curso_id") REFERENCES "public"."cursos"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "secciones_curso" ADD CONSTRAINT "secciones_curso_periodo_id_periodos_academicos_id_fk" FOREIGN KEY ("periodo_id") REFERENCES "public"."periodos_academicos"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "secciones_curso" ADD CONSTRAINT "secciones_curso_docente_id_usuarios_id_fk" FOREIGN KEY ("docente_id") REFERENCES "public"."usuarios"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tarifas_pago" ADD CONSTRAINT "tarifas_pago_tipo_pago_id_tipos_pago_id_fk" FOREIGN KEY ("tipo_pago_id") REFERENCES "public"."tipos_pago"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tarifas_pago" ADD CONSTRAINT "tarifas_pago_periodo_id_periodos_academicos_id_fk" FOREIGN KEY ("periodo_id") REFERENCES "public"."periodos_academicos"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tarifas_pago" ADD CONSTRAINT "tarifas_pago_programa_id_programas_id_fk" FOREIGN KEY ("programa_id") REFERENCES "public"."programas"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "usuarios_roles" ADD CONSTRAINT "usuarios_roles_usuario_id_usuarios_id_fk" FOREIGN KEY ("usuario_id") REFERENCES "public"."usuarios"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "usuarios_roles" ADD CONSTRAINT "usuarios_roles_rol_id_roles_id_fk" FOREIGN KEY ("rol_id") REFERENCES "public"."roles"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "usuarios_roles" ADD CONSTRAINT "usuarios_roles_asignado_por_usuarios_id_fk" FOREIGN KEY ("asignado_por") REFERENCES "public"."usuarios"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "auditoria_usuario_idx" ON "auditoria" USING btree ("usuario_id");--> statement-breakpoint
CREATE INDEX "auditoria_entidad_idx" ON "auditoria" USING btree ("entidad","entidad_id");--> statement-breakpoint
CREATE INDEX "auditoria_creado_en_idx" ON "auditoria" USING btree ("creado_en");--> statement-breakpoint
CREATE INDEX "estudiantes_programa_idx" ON "estudiantes" USING btree ("programa_id");--> statement-breakpoint
CREATE UNIQUE INDEX "horarios_bloque_unico_idx" ON "horarios" USING btree ("seccion_curso_id","dia_semana","hora_inicio");--> statement-breakpoint
CREATE UNIQUE INDEX "matriculas_estudiante_periodo_activa_idx" ON "matriculas" USING btree ("estudiante_id","periodo_id") WHERE "matriculas"."estado" <> 'cancelada';--> statement-breakpoint
CREATE INDEX "matriculas_periodo_idx" ON "matriculas" USING btree ("periodo_id");--> statement-breakpoint
CREATE INDEX "matriculas_programa_idx" ON "matriculas" USING btree ("programa_id");--> statement-breakpoint
CREATE UNIQUE INDEX "matriculas_cursos_unico_idx" ON "matriculas_cursos" USING btree ("matricula_id","seccion_curso_id");--> statement-breakpoint
CREATE INDEX "matriculas_cursos_seccion_idx" ON "matriculas_cursos" USING btree ("seccion_curso_id");--> statement-breakpoint
CREATE UNIQUE INDEX "pagos_aprobado_unico_idx" ON "pagos" USING btree ("inscripcion_id","tipo_pago_id") WHERE "pagos"."estado" = 'aprobado' AND "pagos"."inscripcion_id" IS NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "pagos_referencia_externa_idx" ON "pagos" USING btree ("proveedor","referencia_externa") WHERE "pagos"."proveedor" IS NOT NULL AND "pagos"."referencia_externa" IS NOT NULL;--> statement-breakpoint
CREATE INDEX "pagos_inscripcion_idx" ON "pagos" USING btree ("inscripcion_id");--> statement-breakpoint
CREATE INDEX "pagos_matricula_idx" ON "pagos" USING btree ("matricula_id");--> statement-breakpoint
CREATE INDEX "pagos_usuario_idx" ON "pagos" USING btree ("usuario_id");--> statement-breakpoint
CREATE INDEX "pagos_estado_idx" ON "pagos" USING btree ("estado");--> statement-breakpoint
CREATE UNIQUE INDEX "pagos_eventos_idempotencia_idx" ON "pagos_eventos" USING btree ("proveedor","evento_externo_id");--> statement-breakpoint
CREATE INDEX "pagos_eventos_pago_idx" ON "pagos_eventos" USING btree ("pago_id");--> statement-breakpoint
CREATE INDEX "periodos_estado_idx" ON "periodos_academicos" USING btree ("estado");--> statement-breakpoint
CREATE INDEX "programa_cursos_curso_idx" ON "programa_cursos" USING btree ("curso_id");--> statement-breakpoint
CREATE UNIQUE INDEX "secciones_curso_oferta_idx" ON "secciones_curso" USING btree ("periodo_id","curso_id","grupo");--> statement-breakpoint
CREATE INDEX "secciones_curso_docente_idx" ON "secciones_curso" USING btree ("docente_id");--> statement-breakpoint
CREATE INDEX "secciones_curso_periodo_idx" ON "secciones_curso" USING btree ("periodo_id");--> statement-breakpoint
CREATE UNIQUE INDEX "tarifas_pago_concepto_idx" ON "tarifas_pago" USING btree ("tipo_pago_id","periodo_id",coalesce("programa_id", 0));--> statement-breakpoint
CREATE INDEX "tarifas_pago_periodo_idx" ON "tarifas_pago" USING btree ("periodo_id");--> statement-breakpoint
CREATE INDEX "usuarios_estado_idx" ON "usuarios" USING btree ("estado");--> statement-breakpoint
CREATE INDEX "usuarios_roles_rol_idx" ON "usuarios_roles" USING btree ("rol_id");--> statement-breakpoint
ALTER TABLE "documentos" ADD CONSTRAINT "documentos_revisado_por_usuarios_id_fk" FOREIGN KEY ("revisado_por") REFERENCES "public"."usuarios"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "inscripciones" ADD CONSTRAINT "inscripciones_usuario_id_usuarios_id_fk" FOREIGN KEY ("usuario_id") REFERENCES "public"."usuarios"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "inscripciones" ADD CONSTRAINT "inscripciones_programa_id_programas_id_fk" FOREIGN KEY ("programa_id") REFERENCES "public"."programas"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "inscripciones" ADD CONSTRAINT "inscripciones_periodo_id_periodos_academicos_id_fk" FOREIGN KEY ("periodo_id") REFERENCES "public"."periodos_academicos"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "documentos_revisado_por_idx" ON "documentos" USING btree ("revisado_por");--> statement-breakpoint
CREATE INDEX "inscripciones_usuario_idx" ON "inscripciones" USING btree ("usuario_id");--> statement-breakpoint
CREATE INDEX "inscripciones_programa_idx" ON "inscripciones" USING btree ("programa_id");--> statement-breakpoint
CREATE INDEX "inscripciones_periodo_idx" ON "inscripciones" USING btree ("periodo_id");--> statement-breakpoint
ALTER TABLE "inscripciones" ADD CONSTRAINT "inscripciones_numero_radicado_unique" UNIQUE("numero_radicado");