/**
 * Esquema de Mi Uniautónoma (Neon Postgres + Drizzle ORM).
 *
 * Dominio principal: registro de aspirantes, identidad, estructura académica y pagos.
 * Integridad: FKs explícitas, CHECKs, UNIQUE/índices parciales y catálogos normalizados.
 */

import { sql } from 'drizzle-orm';
import {
  bigserial,
  boolean,
  char,
  check,
  date,
  foreignKey,
  index,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  primaryKey,
  serial,
  smallint,
  text,
  time,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

// ==========================================
// Enums
// ==========================================

export const estadoInscripcionEnum = pgEnum('estado_inscripcion', [
  'borrador',
  'enviada',
  'en_revision',
  'aprobada',
  'rechazada',
]);

export const estadoDocumentoEnum = pgEnum('estado_documento', [
  'pendiente',
  'aprobado',
  'rechazado',
]);

export const metodoAuthEnum = pgEnum('metodo_auth', [
  'credenciales',
  'google_institucional',
]);

export const estadoUsuarioEnum = pgEnum('estado_usuario', [
  'pendiente_verificacion',
  'activo',
  'suspendido',
]);

export const estadoPeriodoEnum = pgEnum('estado_periodo', [
  'planificado',
  'inscripciones',
  'en_curso',
  'finalizado',
]);

export const estadoEstudianteEnum = pgEnum('estado_estudiante', [
  'activo',
  'inactivo',
  'egresado',
  'retirado',
]);

export const estadoMatriculaEnum = pgEnum('estado_matricula', [
  'borrador',
  'en_revision',
  'confirmada',
  'cancelada',
]);

export const estadoCursoMatriculaEnum = pgEnum('estado_curso_matricula', [
  'inscrito',
  'retirado',
]);

export const estadoPagoEnum = pgEnum('estado_pago', [
  'pendiente',
  'en_verificacion',
  'aprobado',
  'rechazado',
  'anulado',
  'expirado',
]);

export const nivelProgramaEnum = pgEnum('nivel_programa', [
  'pregrado',
  'posgrado',
  'educacion_continua',
]);

export const estadoSincronizacionEnum = pgEnum('estado_sincronizacion', [
  'en_progreso',
  'ok',
  'sin_cambios',
  'error',
]);

export const estadoCorreoEnum = pgEnum('estado_correo', ['pendiente', 'enviado', 'error']);

// ==========================================
// Identidad y autorización
// ==========================================

export const roles = pgTable('roles', {
  id: serial('id').primaryKey(),
  codigo: varchar('codigo', { length: 30 }).notNull().unique(),
  nombre: varchar('nombre', { length: 80 }).notNull(),
  descripcion: varchar('descripcion', { length: 255 }),
  creadoEn: timestamp('creado_en', { withTimezone: true }).notNull().defaultNow(),
});

export const usuarios = pgTable(
  'usuarios',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    correo: varchar('correo', { length: 254 }).notNull().unique(),
    nombres: varchar('nombres', { length: 120 }).notNull(),
    apellidos: varchar('apellidos', { length: 120 }).notNull(),
    telefono: varchar('telefono', { length: 32 }),
    passwordHash: text('password_hash'),
    metodoAuth: metodoAuthEnum('metodo_auth').notNull().default('credenciales'),
    estado: estadoUsuarioEnum('estado').notNull().default('pendiente_verificacion'),
    correoVerificadoEn: timestamp('correo_verificado_en', { withTimezone: true }),
    debeCambiarPassword: boolean('debe_cambiar_password').notNull().default(false),
    onboardingAspiranteVistoEn: timestamp('onboarding_aspirante_visto_en', {
      withTimezone: true,
    }),
    ultimoAccesoEn: timestamp('ultimo_acceso_en', { withTimezone: true }),
    creadoEn: timestamp('creado_en', { withTimezone: true }).notNull().defaultNow(),
    actualizadoEn: timestamp('actualizado_en', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    check(
      'usuarios_correo_normalizado_check',
      sql`${table.correo} = lower(btrim(${table.correo}))`,
    ),
    check(
      'usuarios_credenciales_hash_check',
      sql`${table.metodoAuth} <> 'credenciales' OR ${table.passwordHash} IS NOT NULL`,
    ),
    index('usuarios_estado_idx').on(table.estado),
  ],
);

export const usuariosRoles = pgTable(
  'usuarios_roles',
  {
    usuarioId: uuid('usuario_id')
      .notNull()
      .references(() => usuarios.id, { onDelete: 'cascade' }),
    rolId: integer('rol_id')
      .notNull()
      .references(() => roles.id, { onDelete: 'restrict' }),
    asignadoEn: timestamp('asignado_en', { withTimezone: true }).notNull().defaultNow(),
    asignadoPor: uuid('asignado_por').references(() => usuarios.id, { onDelete: 'set null' }),
  },
  (table) => [
    primaryKey({ columns: [table.usuarioId, table.rolId] }),
    index('usuarios_roles_rol_idx').on(table.rolId),
  ],
);

// ==========================================
// División político-administrativa (DIVIPOLA / DANE)
// ==========================================

export const departamentos = pgTable('departamentos', {
  id: serial('id').primaryKey(),
  codigoDane: varchar('codigo_dane', { length: 2 }).notNull().unique(),
  nombre: varchar('nombre', { length: 80 }).notNull().unique(),
});

export const municipios = pgTable(
  'municipios',
  {
    id: serial('id').primaryKey(),
    codigoDane: varchar('codigo_dane', { length: 5 }).notNull().unique(),
    nombre: varchar('nombre', { length: 120 }).notNull(),
    departamentoId: integer('departamento_id')
      .notNull()
      .references(() => departamentos.id, { onDelete: 'restrict' }),
  },
  (table) => [
    uniqueIndex('municipios_departamento_nombre_idx').on(table.departamentoId, table.nombre),
    index('municipios_departamento_idx').on(table.departamentoId),
  ],
);

// ==========================================
// Estructura académica
// ==========================================

export const programas = pgTable(
  'programas',
  {
    id: serial('id').primaryKey(),
    /** _id del documento en la API de programas. */
    idExterno: varchar('id_externo', { length: 40 }).notNull().unique(),
    codigoCu: varchar('codigo_cu', { length: 20 }).notNull().unique(),
    codigoSnies: varchar('codigo_snies', { length: 20 }).unique(),
    titulo: varchar('titulo', { length: 200 }).notNull(),
    nivel: nivelProgramaEnum('nivel').notNull(),
    tipo: varchar('tipo', { length: 60 }).notNull(),
    facultad: varchar('facultad', { length: 160 }).notNull(),
    modalidadPrincipal: varchar('modalidad_principal', { length: 40 }).notNull(),
    duracion: varchar('duracion', { length: 60 }).notNull(),
    semestres: smallint('semestres'),
    creditos: smallint('creditos'),
    sede: varchar('sede', { length: 80 }).notNull(),
    municipio: varchar('municipio', { length: 120 }).notNull(),
    departamento: varchar('departamento', { length: 120 }).notNull(),
    resolucion: varchar('resolucion', { length: 40 }),
    fechaResolucion: date('fecha_resolucion'),
    costoMatricula: numeric('costo_matricula', { precision: 12, scale: 2 }),
    estadoSnies: varchar('estado_snies', { length: 40 }),

    // Estado
    activoApi: boolean('activo_api').notNull().default(true),
    publicado: boolean('publicado').notNull().default(true),

    // Presentación
    descripcion: text('descripcion'),
    imagen: text('imagen'),
    imagenR: varchar('imagen_r', { length: 160 }),
    videoUrl: text('video_url'),
    nota: text('nota'),

    // Sincronización
    apiActualizadoEn: timestamp('api_actualizado_en', { withTimezone: true }),
    contenidoHash: varchar('contenido_hash', { length: 64 }).notNull(),
    sincronizadoEn: timestamp('sincronizado_en', { withTimezone: true }).notNull().defaultNow(),
    creadoEn: timestamp('creado_en', { withTimezone: true }).notNull().defaultNow(),
    actualizadoEn: timestamp('actualizado_en', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    check(
      'programas_semestres_check',
      sql`${table.semestres} IS NULL OR ${table.semestres} > 0`,
    ),
    check(
      'programas_creditos_check',
      sql`${table.creditos} IS NULL OR ${table.creditos} > 0`,
    ),
    check(
      'programas_costo_check',
      sql`${table.costoMatricula} IS NULL OR ${table.costoMatricula} >= 0`,
    ),
    index('programas_oferta_idx').on(table.nivel, table.activoApi, table.publicado),
  ],
);

export const programasModalidades = pgTable(
  'programas_modalidades',
  {
    programaId: integer('programa_id')
      .notNull()
      .references(() => programas.id, { onDelete: 'cascade' }),
    modalidad: varchar('modalidad', { length: 40 }).notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.programaId, table.modalidad] }),
  ],
);

export const periodosAcademicos = pgTable(
  'periodos_academicos',
  {
    id: serial('id').primaryKey(),
    codigo: varchar('codigo', { length: 20 }).notNull().unique(),
    nombre: varchar('nombre', { length: 120 }).notNull(),
    fechaInicio: date('fecha_inicio').notNull(),
    fechaFin: date('fecha_fin').notNull(),
    estado: estadoPeriodoEnum('estado').notNull().default('planificado'),
    creadoEn: timestamp('creado_en', { withTimezone: true }).notNull().defaultNow(),
    actualizadoEn: timestamp('actualizado_en', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    check('periodos_fechas_check', sql`${table.fechaFin} > ${table.fechaInicio}`),
    index('periodos_estado_idx').on(table.estado),
  ],
);

export const cursos = pgTable(
  'cursos',
  {
    id: serial('id').primaryKey(),
    /** Cada curso (asignatura) pertenece a un programa académico. */
    programaId: integer('programa_id')
      .notNull()
      .references(() => programas.id, { onDelete: 'restrict' }),
    codigo: varchar('codigo', { length: 24 }).notNull(),
    nombre: varchar('nombre', { length: 160 }).notNull(),
    descripcion: text('descripcion'),
    creditos: smallint('creditos').notNull(),
    activo: boolean('activo').notNull().default(true),
    creadoEn: timestamp('creado_en', { withTimezone: true }).notNull().defaultNow(),
    actualizadoEn: timestamp('actualizado_en', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    check('cursos_creditos_check', sql`${table.creditos} > 0`),
    uniqueIndex('cursos_programa_codigo_idx').on(table.programaId, table.codigo),
  ],
);

export const seccionesCurso = pgTable(
  'secciones_curso',
  {
    id: serial('id').primaryKey(),
    cursoId: integer('curso_id')
      .notNull()
      .references(() => cursos.id, { onDelete: 'restrict' }),
    periodoId: integer('periodo_id')
      .notNull()
      .references(() => periodosAcademicos.id, { onDelete: 'restrict' }),
    docenteId: uuid('docente_id').references(() => usuarios.id, { onDelete: 'set null' }),
    grupo: varchar('grupo', { length: 10 }).notNull(),
    cuposMaximos: smallint('cupos_maximos').notNull().default(0),
    activo: boolean('activo').notNull().default(true),
    creadoEn: timestamp('creado_en', { withTimezone: true }).notNull().defaultNow(),
    actualizadoEn: timestamp('actualizado_en', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('secciones_curso_oferta_idx').on(table.periodoId, table.cursoId, table.grupo),
    check('secciones_cupos_check', sql`${table.cuposMaximos} >= 0`),
    index('secciones_curso_docente_idx').on(table.docenteId),
    index('secciones_curso_periodo_idx').on(table.periodoId),
  ],
);

export const horarios = pgTable(
  'horarios',
  {
    id: serial('id').primaryKey(),
    seccionCursoId: integer('seccion_curso_id')
      .notNull()
      .references(() => seccionesCurso.id, { onDelete: 'cascade' }),
    diaSemana: smallint('dia_semana').notNull(),
    horaInicio: time('hora_inicio').notNull(),
    horaFin: time('hora_fin').notNull(),
    aula: varchar('aula', { length: 40 }),
    sede: varchar('sede', { length: 80 }),
    creadoEn: timestamp('creado_en', { withTimezone: true }).notNull().defaultNow(),
    actualizadoEn: timestamp('actualizado_en', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    check(
      'horarios_dia_semana_check',
      sql`${table.diaSemana} BETWEEN 1 AND 7`,
    ),
    check('horarios_rango_horas_check', sql`${table.horaFin} > ${table.horaInicio}`),
    uniqueIndex('horarios_bloque_unico_idx').on(
      table.seccionCursoId,
      table.diaSemana,
      table.horaInicio,
    ),
  ],
);

// ==========================================
// Estudiantes y matrícula
// ==========================================

export const estudiantes = pgTable(
  'estudiantes',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    usuarioId: uuid('usuario_id')
      .notNull()
      .unique()
      .references(() => usuarios.id, { onDelete: 'restrict' }),
    codigoEstudiante: varchar('codigo_estudiante', { length: 30 }).notNull().unique(),
    programaId: integer('programa_id')
      .notNull()
      .references(() => programas.id, { onDelete: 'restrict' }),
    estado: estadoEstudianteEnum('estado').notNull().default('activo'),
    fechaIngreso: date('fecha_ingreso'),
    creadoEn: timestamp('creado_en', { withTimezone: true }).notNull().defaultNow(),
    actualizadoEn: timestamp('actualizado_en', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('estudiantes_programa_idx').on(table.programaId)],
);

export const matriculas = pgTable(
  'matriculas',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    estudianteId: uuid('estudiante_id')
      .notNull()
      .references(() => estudiantes.id, { onDelete: 'restrict' }),
    periodoId: integer('periodo_id')
      .notNull()
      .references(() => periodosAcademicos.id, { onDelete: 'restrict' }),
    programaId: integer('programa_id')
      .notNull()
      .references(() => programas.id, { onDelete: 'restrict' }),
    estado: estadoMatriculaEnum('estado').notNull().default('borrador'),
    fechaConfirmacion: timestamp('fecha_confirmacion', { withTimezone: true }),
    creadoEn: timestamp('creado_en', { withTimezone: true }).notNull().defaultNow(),
    actualizadoEn: timestamp('actualizado_en', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('matriculas_estudiante_periodo_activa_idx')
      .on(table.estudianteId, table.periodoId)
      .where(sql`${table.estado} <> 'cancelada'`),
    index('matriculas_periodo_idx').on(table.periodoId),
    index('matriculas_programa_idx').on(table.programaId),
  ],
);

export const matriculasCursos = pgTable(
  'matriculas_cursos',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    matriculaId: uuid('matricula_id')
      .notNull()
      .references(() => matriculas.id, { onDelete: 'cascade' }),
    seccionCursoId: integer('seccion_curso_id')
      .notNull()
      .references(() => seccionesCurso.id, { onDelete: 'restrict' }),
    estado: estadoCursoMatriculaEnum('estado').notNull().default('inscrito'),
    creadoEn: timestamp('creado_en', { withTimezone: true }).notNull().defaultNow(),
    actualizadoEn: timestamp('actualizado_en', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('matriculas_cursos_unico_idx').on(table.matriculaId, table.seccionCursoId),
    index('matriculas_cursos_seccion_idx').on(table.seccionCursoId),
  ],
);

// ==========================================
// Admisión (inscripciones y documentos)
// ==========================================

export const inscripciones = pgTable(
  'inscripciones',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    numeroRadicado: varchar('numero_radicado', { length: 24 }).unique(),
    usuarioId: uuid('usuario_id').references(() => usuarios.id, { onDelete: 'set null' }),
    // Nulos permitidos solo para inscripciones históricas previas al catálogo de programas.
    programaId: integer('programa_id').references(() => programas.id, { onDelete: 'restrict' }),
    modalidad: varchar('modalidad', { length: 40 }),
    /** Snapshot de la oferta al momento de la inscripción. */
    programaTitulo: varchar('programa_titulo', { length: 200 }),
    programaNivel: nivelProgramaEnum('programa_nivel'),
    periodoId: integer('periodo_id').references(() => periodosAcademicos.id, {
      onDelete: 'restrict',
    }),

    // Identificación
    tipoDocumento: varchar('tipo_documento', { length: 40 }).notNull(),
    numeroDocumento: varchar('numero_documento', { length: 32 }).notNull(),
    fechaExpedicionDocumento: date('fecha_expedicion_documento'),
    municipioExpedicionId: integer('municipio_expedicion_id').references(() => municipios.id, {
      onDelete: 'restrict',
    }),

    // Datos personales
    primerNombre: varchar('primer_nombre', { length: 80 }).notNull(),
    segundoNombre: varchar('segundo_nombre', { length: 80 }),
    primerApellido: varchar('primer_apellido', { length: 80 }).notNull(),
    segundoApellido: varchar('segundo_apellido', { length: 80 }),
    fechaNacimiento: date('fecha_nacimiento').notNull(),
    municipioNacimientoId: integer('municipio_nacimiento_id').references(() => municipios.id, {
      onDelete: 'restrict',
    }),
    sexoBiologico: varchar('sexo_biologico', { length: 32 }).notNull(),
    genero: varchar('genero', { length: 40 }).notNull(),

    // Residencia y contacto
    direccionResidencia: varchar('direccion_residencia', { length: 200 }).notNull(),
    municipioResidenciaId: integer('municipio_residencia_id').references(() => municipios.id, {
      onDelete: 'restrict',
    }),
    celularPrincipal: varchar('celular_principal', { length: 32 }).notNull(),
    celularAdicional: varchar('celular_adicional', { length: 32 }).notNull(),
    parentescoContacto: varchar('parentesco_contacto', { length: 60 }).notNull(),
    correo: varchar('correo', { length: 254 }).notNull(),

    // Proceso
    requiereHomologacion: boolean('requiere_homologacion').notNull().default(false),
    estado: estadoInscripcionEnum('estado').notNull().default('borrador'),
    consentimientoAceptadoEn: timestamp('consentimiento_aceptado_en', { withTimezone: true }),

    // Revisión por admisiones
    revisadoPor: uuid('revisado_por').references(() => usuarios.id, { onDelete: 'set null' }),
    revisadoEn: timestamp('revisado_en', { withTimezone: true }),
    observacionesRevision: text('observaciones_revision'),

    creadaEn: timestamp('creada_en', { withTimezone: true }).notNull().defaultNow(),
    actualizadaEn: timestamp('actualizada_en', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    // La modalidad elegida debe existir para el programa elegido.
    foreignKey({
      name: 'inscripciones_programa_modalidad_fk',
      columns: [table.programaId, table.modalidad],
      foreignColumns: [programasModalidades.programaId, programasModalidades.modalidad],
    }).onDelete('restrict'),
    check(
      'inscripciones_programa_completo_check',
      sql`num_nonnulls(${table.programaId}, ${table.modalidad}, ${table.programaTitulo}, ${table.programaNivel}) IN (0, 4)`,
    ),
    check(
      'inscripciones_fechas_check',
      sql`${table.fechaExpedicionDocumento} IS NULL OR ${table.fechaExpedicionDocumento} >= ${table.fechaNacimiento}`,
    ),
    check(
      'inscripciones_correo_normalizado_check',
      sql`${table.correo} = lower(btrim(${table.correo}))`,
    ),
    check(
      'inscripciones_sexo_biologico_check',
      sql`${table.sexoBiologico} IN ('femenino', 'masculino')`,
    ),
    index('inscripciones_correo_idx').on(table.correo),
    index('inscripciones_documento_idx').on(table.tipoDocumento, table.numeroDocumento),
    index('inscripciones_estado_idx').on(table.estado),
    index('inscripciones_usuario_idx').on(table.usuarioId),
    index('inscripciones_programa_idx').on(table.programaId),
    index('inscripciones_periodo_idx').on(table.periodoId),
    index('inscripciones_municipio_nacimiento_idx').on(table.municipioNacimientoId),
    index('inscripciones_municipio_expedicion_idx').on(table.municipioExpedicionId),
    index('inscripciones_municipio_residencia_idx').on(table.municipioResidenciaId),
    index('inscripciones_revisado_por_idx').on(table.revisadoPor),
  ],
);

export const documentos = pgTable(
  'documentos',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    inscripcionId: uuid('inscripcion_id')
      .notNull()
      .references(() => inscripciones.id, { onDelete: 'cascade' }),

    tipo: varchar('tipo', { length: 60 }).notNull(),
    /** Clave del objeto en Neon Object Storage (nunca el contenido). */
    objectKey: text('object_key').notNull(),
    nombreOriginal: varchar('nombre_original', { length: 255 }).notNull(),
    contentType: varchar('content_type', { length: 100 }).notNull(),
    tamanoBytes: integer('tamano_bytes').notNull(),
    sha256: varchar('sha256', { length: 64 }).notNull(),
    estado: estadoDocumentoEnum('estado').notNull().default('pendiente'),
    revisadoPor: uuid('revisado_por').references(() => usuarios.id, { onDelete: 'set null' }),
    revisadoEn: timestamp('revisado_en', { withTimezone: true }),
    motivoRechazo: varchar('motivo_rechazo', { length: 255 }),
    creadoEn: timestamp('creado_en', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('documentos_object_key_idx').on(table.objectKey),
    index('documentos_inscripcion_idx').on(table.inscripcionId),
    index('documentos_revisado_por_idx').on(table.revisadoPor),
  ],
);

// ==========================================
// Pagos
// ==========================================

export const tiposPago = pgTable('tipos_pago', {
  id: serial('id').primaryKey(),
  codigo: varchar('codigo', { length: 30 }).notNull().unique(),
  nombre: varchar('nombre', { length: 100 }).notNull(),
  descripcion: varchar('descripcion', { length: 255 }),
  activo: boolean('activo').notNull().default(true),
  creadoEn: timestamp('creado_en', { withTimezone: true }).notNull().defaultNow(),
  actualizadoEn: timestamp('actualizado_en', { withTimezone: true }).notNull().defaultNow(),
});

export const tarifasPago = pgTable(
  'tarifas_pago',
  {
    id: serial('id').primaryKey(),
    tipoPagoId: integer('tipo_pago_id')
      .notNull()
      .references(() => tiposPago.id, { onDelete: 'restrict' }),
    periodoId: integer('periodo_id')
      .notNull()
      .references(() => periodosAcademicos.id, { onDelete: 'restrict' }),
    programaId: integer('programa_id').references(() => programas.id, { onDelete: 'restrict' }),
    monto: numeric('monto', { precision: 12, scale: 2 }).notNull(),
    moneda: char('moneda', { length: 3 }).notNull().default('COP'),
    vigenteDesde: date('vigente_desde').notNull(),
    vigenteHasta: date('vigente_hasta'),
    activo: boolean('activo').notNull().default(true),
    creadoEn: timestamp('creado_en', { withTimezone: true }).notNull().defaultNow(),
    actualizadoEn: timestamp('actualizado_en', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('tarifas_pago_concepto_idx').on(
      table.tipoPagoId,
      table.periodoId,
      sql`coalesce(${table.programaId}, 0)`,
    ),
    check('tarifas_pago_monto_check', sql`${table.monto} >= 0`),
    check(
      'tarifas_pago_vigencia_check',
      sql`${table.vigenteHasta} IS NULL OR ${table.vigenteHasta} >= ${table.vigenteDesde}`,
    ),
    index('tarifas_pago_periodo_idx').on(table.periodoId),
  ],
);

export const pagos = pgTable(
  'pagos',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    tipoPagoId: integer('tipo_pago_id')
      .notNull()
      .references(() => tiposPago.id, { onDelete: 'restrict' }),
    inscripcionId: uuid('inscripcion_id').references(() => inscripciones.id, {
      onDelete: 'restrict',
    }),
    matriculaId: uuid('matricula_id').references(() => matriculas.id, { onDelete: 'restrict' }),
    usuarioId: uuid('usuario_id')
      .notNull()
      .references(() => usuarios.id, { onDelete: 'restrict' }),
    periodoId: integer('periodo_id')
      .notNull()
      .references(() => periodosAcademicos.id, { onDelete: 'restrict' }),
    referencia: varchar('referencia', { length: 40 }).notNull().unique(),
    monto: numeric('monto', { precision: 12, scale: 2 }).notNull(),
    moneda: char('moneda', { length: 3 }).notNull().default('COP'),
    estado: estadoPagoEnum('estado').notNull().default('pendiente'),
    proveedor: varchar('proveedor', { length: 60 }),
    enlacePago: text('enlace_pago'),
    referenciaExterna: varchar('referencia_externa', { length: 120 }),
    pagadoEn: timestamp('pagado_en', { withTimezone: true }),
    confirmadoPor: uuid('confirmado_por').references(() => usuarios.id, { onDelete: 'set null' }),
    creadoEn: timestamp('creado_en', { withTimezone: true }).notNull().defaultNow(),
    actualizadoEn: timestamp('actualizado_en', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    check(
      'pagos_un_solo_destino_check',
      sql`num_nonnulls(${table.inscripcionId}, ${table.matriculaId}) = 1`,
    ),
    check('pagos_monto_check', sql`${table.monto} >= 0`),
    uniqueIndex('pagos_aprobado_unico_idx')
      .on(table.inscripcionId, table.tipoPagoId)
      .where(sql`${table.estado} = 'aprobado' AND ${table.inscripcionId} IS NOT NULL`),
    uniqueIndex('pagos_referencia_externa_idx')
      .on(table.proveedor, table.referenciaExterna)
      .where(
        sql`${table.proveedor} IS NOT NULL AND ${table.referenciaExterna} IS NOT NULL`,
      ),
    index('pagos_inscripcion_idx').on(table.inscripcionId),
    index('pagos_matricula_idx').on(table.matriculaId),
    index('pagos_usuario_idx').on(table.usuarioId),
    index('pagos_estado_idx').on(table.estado),
  ],
);

export const pagosEventos = pgTable(
  'pagos_eventos',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    pagoId: uuid('pago_id')
      .notNull()
      .references(() => pagos.id, { onDelete: 'cascade' }),
    proveedor: varchar('proveedor', { length: 60 }).notNull(),
    eventoExternoId: varchar('evento_externo_id', { length: 120 }).notNull(),
    tipoEvento: varchar('tipo_evento', { length: 80 }).notNull(),
    payload: jsonb('payload').notNull(),
    recibidoEn: timestamp('recibido_en', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('pagos_eventos_idempotencia_idx').on(table.proveedor, table.eventoExternoId),
    index('pagos_eventos_pago_idx').on(table.pagoId),
  ],
);

// ==========================================
// Sincronización de la oferta académica (API externa → BD)
// ==========================================

export const sincronizacionOfertas = pgTable(
  'sincronizacion_ofertas',
  {
    id: bigserial('id', { mode: 'number' }).primaryKey(),
    fuente: text('fuente').notNull(),
    version: varchar('version', { length: 40 }),
    generadoEnApi: timestamp('generado_en_api', { withTimezone: true }),
    hashPayload: varchar('hash_payload', { length: 64 }),
    estado: estadoSincronizacionEnum('estado').notNull(),
    creados: integer('creados').notNull().default(0),
    actualizados: integer('actualizados').notNull().default(0),
    sinCambios: integer('sin_cambios').notNull().default(0),
    desactivados: integer('desactivados').notNull().default(0),
    error: text('error'),
    disparadaPor: varchar('disparada_por', { length: 20 }).notNull(),
    iniciadaEn: timestamp('iniciada_en', { withTimezone: true }).notNull().defaultNow(),
    finalizadaEn: timestamp('finalizada_en', { withTimezone: true }),
  },
  (table) => [
    index('sincronizacion_ofertas_estado_idx').on(table.estado, table.finalizadaEn),
    index('sincronizacion_ofertas_iniciada_idx').on(table.iniciadaEn),
  ],
);

// ==========================================
// Correos salientes (outbox → Resend)
// ==========================================

export const correosSalientes = pgTable(
  'correos_salientes',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    tipo: varchar('tipo', { length: 60 }).notNull(),
    destinatario: varchar('destinatario', { length: 254 }).notNull(),
    payload: jsonb('payload').notNull(),
    estado: estadoCorreoEnum('estado').notNull().default('pendiente'),
    intentos: integer('intentos').notNull().default(0),
    error: text('error'),
    proveedorId: varchar('proveedor_id', { length: 100 }),
    creadoEn: timestamp('creado_en', { withTimezone: true }).notNull().defaultNow(),
    enviadoEn: timestamp('enviado_en', { withTimezone: true }),
    proximoIntentoEn: timestamp('proximo_intento_en', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index('correos_salientes_pendientes_idx').on(table.estado, table.proximoIntentoEn),
    index('correos_salientes_creado_idx').on(table.creadoEn),
  ],
);

// ==========================================
// Auditoría
// ==========================================

export const auditoria = pgTable(
  'auditoria',
  {
    id: bigserial('id', { mode: 'number' }).primaryKey(),
    usuarioId: uuid('usuario_id').references(() => usuarios.id, { onDelete: 'set null' }),
    accion: varchar('accion', { length: 80 }).notNull(),
    entidad: varchar('entidad', { length: 60 }),
    entidadId: varchar('entidad_id', { length: 80 }),
    datos: jsonb('datos'),
    ipHash: varchar('ip_hash', { length: 64 }),
    creadoEn: timestamp('creado_en', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('auditoria_usuario_idx').on(table.usuarioId),
    index('auditoria_entidad_idx').on(table.entidad, table.entidadId),
    index('auditoria_creado_en_idx').on(table.creadoEn),
  ],
);

// ==========================================
// Tipos inferidos
// ==========================================

export type Rol = typeof roles.$inferSelect;
export type Usuario = typeof usuarios.$inferSelect;
export type NuevoUsuario = typeof usuarios.$inferInsert;
export type Departamento = typeof departamentos.$inferSelect;
export type Municipio = typeof municipios.$inferSelect;
export type Programa = typeof programas.$inferSelect;
export type NuevoPrograma = typeof programas.$inferInsert;
export type ProgramaModalidad = typeof programasModalidades.$inferSelect;
export type SincronizacionOferta = typeof sincronizacionOfertas.$inferSelect;
export type Inscripcion = typeof inscripciones.$inferSelect;
export type NuevaInscripcion = typeof inscripciones.$inferInsert;
export type CorreoSaliente = typeof correosSalientes.$inferSelect;
export type NuevoCorreoSaliente = typeof correosSalientes.$inferInsert;
export type Documento = typeof documentos.$inferSelect;
export type NuevoDocumento = typeof documentos.$inferInsert;
export type Pago = typeof pagos.$inferSelect;
export type NuevoPago = typeof pagos.$inferInsert;
