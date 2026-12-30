/**
 * Seed idempotente de catálogos: roles, tipos de pago y DIVIPOLA (departamentos/municipios).
 * Uso: pnpm db:seed
 */

import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { sql } from 'drizzle-orm';
import { getDb, getPool } from '../src/lib/db';
import {
  departamentos,
  municipios,
  roles,
  tiposPago,
} from '../src/lib/db/schema';

if (existsSync('.env.local')) {
  process.loadEnvFile('.env.local');
}

const ROLES = [
  { codigo: 'aspirante', nombre: 'Aspirante', descripcion: 'Persona interesada en ingresar a la Universidad' },
  { codigo: 'estudiante', nombre: 'Estudiante', descripcion: 'Estudiante activo de un programa académico' },
  { codigo: 'docente', nombre: 'Docente', descripcion: 'Docente de la Universidad' },
  { codigo: 'administrativo', nombre: 'Administrativo', descripcion: 'Personal administrativo' },
  { codigo: 'admisiones', nombre: 'Admisiones', descripcion: 'Personal que revisa inscripciones y asigna credenciales' },
  { codigo: 'admin', nombre: 'Administrador', descripcion: 'Administración del sistema' },
  { codigo: 'superadmin', nombre: 'Superadministrador', descripcion: 'Control total del sistema' },
];

const TIPOS_PAGO = [
  { codigo: 'inscripcion', nombre: 'Derecho de inscripción', descripcion: 'Pago para iniciar el proceso de admisión' },
  { codigo: 'matricula', nombre: 'Matrícula', descripcion: 'Pago de matrícula del periodo académico' },
  { codigo: 'certificados', nombre: 'Certificados', descripcion: 'Expedición de certificados y constancias' },
  { codigo: 'otro', nombre: 'Otro', descripcion: 'Otros conceptos de pago autorizados' },
];

interface DivipolaArchivo {
  departamentos: Array<{
    codigo: string;
    nombre: string;
    municipios: Array<{ codigo: string; nombre: string }>;
  }>;
}

async function seedDivipola(): Promise<{ departamentos: number; municipios: number }> {
  const divipola = JSON.parse(
    readFileSync(join(process.cwd(), 'src/data/divipola.json'), 'utf8'),
  ) as DivipolaArchivo;
  const db = getDb();

  await db
    .insert(departamentos)
    .values(
      divipola.departamentos.map((depto) => ({
        codigoDane: depto.codigo,
        nombre: depto.nombre,
      })),
    )
    .onConflictDoUpdate({
      target: departamentos.codigoDane,
      set: { nombre: sql`excluded.nombre` },
    });

  const deptoRows = await db
    .select({ id: departamentos.id, codigoDane: departamentos.codigoDane })
    .from(departamentos);
  const idPorCodigo = new Map(deptoRows.map((d) => [d.codigoDane, d.id]));

  const valores = divipola.departamentos.flatMap((depto) =>
    depto.municipios.map((municipio) => ({
      codigoDane: municipio.codigo,
      nombre: municipio.nombre,
      departamentoId: idPorCodigo.get(depto.codigo) ?? 0,
    })),
  );

  for (let i = 0; i < valores.length; i += 200) {
    await db
      .insert(municipios)
      .values(valores.slice(i, i + 200))
      .onConflictDoUpdate({
        target: municipios.codigoDane,
        set: {
          nombre: sql`excluded.nombre`,
          departamentoId: sql`excluded.departamento_id`,
        },
      });
  }

  return { departamentos: divipola.departamentos.length, municipios: valores.length };
}

async function main() {
  const db = getDb();

  for (const rol of ROLES) {
    await db
      .insert(roles)
      .values(rol)
      .onConflictDoUpdate({
        target: roles.codigo,
        set: { nombre: rol.nombre, descripcion: rol.descripcion },
      });
  }

  for (const tipo of TIPOS_PAGO) {
    await db
      .insert(tiposPago)
      .values(tipo)
      .onConflictDoUpdate({
        target: tiposPago.codigo,
        set: { nombre: tipo.nombre, descripcion: tipo.descripcion },
      });
  }

  const divipola = await seedDivipola();

  console.log(
    `Seed completo: ${ROLES.length} roles, ${TIPOS_PAGO.length} tipos de pago, ${divipola.departamentos} departamentos, ${divipola.municipios} municipios.`,
  );
}

main()
  .catch((error: unknown) => {
    console.error('Seed falló:', error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await getPool().end().catch(() => undefined);
  });
