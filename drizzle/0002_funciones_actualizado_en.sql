-- Mantiene actualizado_en / actualizada_en en cada UPDATE, sin depender de la app.
CREATE OR REPLACE FUNCTION set_actualizado_en()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.actualizado_en = now();
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION set_inscripcion_actualizada_en()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.actualizada_en = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER usuarios_set_actualizado_en
  BEFORE UPDATE ON usuarios
  FOR EACH ROW EXECUTE FUNCTION set_actualizado_en();

CREATE TRIGGER programas_set_actualizado_en
  BEFORE UPDATE ON programas
  FOR EACH ROW EXECUTE FUNCTION set_actualizado_en();

CREATE TRIGGER periodos_academicos_set_actualizado_en
  BEFORE UPDATE ON periodos_academicos
  FOR EACH ROW EXECUTE FUNCTION set_actualizado_en();

CREATE TRIGGER cursos_set_actualizado_en
  BEFORE UPDATE ON cursos
  FOR EACH ROW EXECUTE FUNCTION set_actualizado_en();

CREATE TRIGGER secciones_curso_set_actualizado_en
  BEFORE UPDATE ON secciones_curso
  FOR EACH ROW EXECUTE FUNCTION set_actualizado_en();

CREATE TRIGGER horarios_set_actualizado_en
  BEFORE UPDATE ON horarios
  FOR EACH ROW EXECUTE FUNCTION set_actualizado_en();

CREATE TRIGGER estudiantes_set_actualizado_en
  BEFORE UPDATE ON estudiantes
  FOR EACH ROW EXECUTE FUNCTION set_actualizado_en();

CREATE TRIGGER matriculas_set_actualizado_en
  BEFORE UPDATE ON matriculas
  FOR EACH ROW EXECUTE FUNCTION set_actualizado_en();

CREATE TRIGGER matriculas_cursos_set_actualizado_en
  BEFORE UPDATE ON matriculas_cursos
  FOR EACH ROW EXECUTE FUNCTION set_actualizado_en();

CREATE TRIGGER tipos_pago_set_actualizado_en
  BEFORE UPDATE ON tipos_pago
  FOR EACH ROW EXECUTE FUNCTION set_actualizado_en();

CREATE TRIGGER tarifas_pago_set_actualizado_en
  BEFORE UPDATE ON tarifas_pago
  FOR EACH ROW EXECUTE FUNCTION set_actualizado_en();

CREATE TRIGGER pagos_set_actualizado_en
  BEFORE UPDATE ON pagos
  FOR EACH ROW EXECUTE FUNCTION set_actualizado_en();

CREATE TRIGGER inscripciones_set_actualizada_en
  BEFORE UPDATE ON inscripciones
  FOR EACH ROW EXECUTE FUNCTION set_inscripcion_actualizada_en();
