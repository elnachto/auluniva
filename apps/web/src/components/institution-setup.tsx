'use client';

import { useEffect, useState, type FormEvent } from 'react';
import {
  initializeInstitution,
  readInstitution,
  type InstitutionReport,
} from '../lib/institution-client';

export function InstitutionSetup() {
  const [report, setReport] = useState<InstitutionReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    void readInstitution(controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setReport(result);
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setError(
            'No se pudo consultar la institución. Comprueba los servicios y las migraciones.',
          );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [attempt]);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    setSaving(true);
    setError('');
    setMessage('Guardando tu institución…');
    try {
      const institution = await initializeInstitution(
        String(fields.get('name') ?? '').trim(),
        String(fields.get('code') ?? '')
          .trim()
          .toLowerCase(),
        String(fields.get('setupToken') ?? '').trim(),
      );
      form.reset();
      setReport({ institution });
      setMessage('Tu institución quedó guardada. Se conservará al recargar y reiniciar Auluniva.');
    } catch (cause) {
      setMessage('');
      setError(cause instanceof Error ? cause.message : 'No se pudo guardar la institución.');
    } finally {
      setSaving(false);
    }
  }

  const institution = report?.institution;
  return (
    <section
      className="institution-panel"
      aria-labelledby="institution-title"
      aria-busy={loading || saving}
    >
      <div className="panel-heading">
        <div>
          <h2 id="institution-title">Tu institución</h2>
          <p>
            {institution
              ? 'El comienzo de tu espacio académico.'
              : 'Demos nombre al lugar donde aprenderán juntos.'}
          </p>
        </div>
        <button
          className="institution-refresh"
          type="button"
          disabled={loading || saving}
          onClick={() => setAttempt((current) => current + 1)}
        >
          {loading ? 'Consultando…' : 'Volver a consultar'}
        </button>
      </div>
      {!loading && institution && (
        <div className="institution-identity">
          <h3>{institution.name}</h3>
          <p>
            Código de la institución: <strong>{institution.code}</strong>
          </p>
          <p>
            La institución de esta instalación está registrada. Continúa abajo con la primera cuenta
            administradora. Campus y organización académica llegarán después.
          </p>
        </div>
      )}
      {!loading && report && !institution && (
        <form className="institution-form" onSubmit={save}>
          <div className="institution-fields">
            <div className="institution-field">
              <label htmlFor="institution-name">Nombre de la institución</label>
              <input
                id="institution-name"
                name="name"
                autoComplete="organization"
                required
                minLength={3}
                maxLength={160}
                disabled={saving}
              />
            </div>
            <div className="institution-field">
              <label htmlFor="institution-code">Código</label>
              <input
                id="institution-code"
                name="code"
                autoComplete="off"
                required
                minLength={2}
                maxLength={50}
                pattern="[a-zA-Z][a-zA-Z0-9\-]{1,49}"
                aria-describedby="institution-code-help"
                disabled={saving}
              />
              <p id="institution-code-help">
                De 2 a 50 caracteres: letras sin acentos, números o guiones. Empieza con una letra.
              </p>
            </div>
          </div>
          <div className="institution-field">
            <label htmlFor="installation-key">Clave de instalación</label>
            <input
              id="installation-key"
              name="setupToken"
              type="password"
              autoComplete="off"
              required
              minLength={32}
              maxLength={128}
              aria-describedby="installation-key-help"
              disabled={saving}
            />
            <p id="installation-key-help">
              La clave que preparó la persona responsable de instalar Auluniva. Solo autoriza este
              primer registro.
            </p>
          </div>
          <div className="institution-submit">
            <button type="submit" className="check-button" disabled={saving}>
              {saving ? 'Guardando…' : 'Guardar institución'}
            </button>
            <p>
              Este registro se guarda una sola vez. Revisa el nombre y código antes de continuar.
            </p>
          </div>
        </form>
      )}
      <p className="institution-feedback" role="status" aria-live="polite">
        {message}
      </p>
      {error && (
        <p className="status-message" data-state="unavailable" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}
