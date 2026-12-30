ALTER TABLE "programa_cursos" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
DROP TABLE "programa_cursos" CASCADE;--> statement-breakpoint
ALTER TABLE "cursos" DROP CONSTRAINT "cursos_codigo_unique";--> statement-breakpoint
ALTER TABLE "programas" DROP CONSTRAINT "programas_codigo_unique";--> statement-breakpoint
ALTER TABLE "inscripciones" DROP COLUMN "nombres";--> statement-breakpoint
ALTER TABLE "inscripciones" DROP COLUMN "apellidos";--> statement-breakpoint
ALTER TABLE "inscripciones" DROP COLUMN "lugar_nacimiento_ciudad";--> statement-breakpoint
ALTER TABLE "inscripciones" DROP COLUMN "lugar_nacimiento_departamento";--> statement-breakpoint
ALTER TABLE "inscripciones" DROP COLUMN "lugar_nacimiento_pais";--> statement-breakpoint
ALTER TABLE "inscripciones" DROP COLUMN "ciudad_residencia";--> statement-breakpoint
ALTER TABLE "inscripciones" DROP COLUMN "telefono_principal";--> statement-breakpoint
ALTER TABLE "inscripciones" DROP COLUMN "telefono_adicional";--> statement-breakpoint
ALTER TABLE "programas" DROP COLUMN "codigo";--> statement-breakpoint
ALTER TABLE "programas" DROP COLUMN "nombre";--> statement-breakpoint
ALTER TABLE "programas" DROP COLUMN "activo";