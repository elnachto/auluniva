'use client';

import { useEffect, useState } from 'react';
import {
  readInstallationStatus,
  type InstallationReport,
} from '../lib/api-client';

const labels = {
  available: 'Disponible',
  unavailable: 'No disponible',
  unreachable: 'Sin respuesta',
  unknown: 'Sin confirmar',
} as const;

export function InstallationStatus() {
  const [report, setReport] = useState<InstallationReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    void readInstallationStatus(controller.signal).then((result) => {
      if (!controller.signal.aborted) {
        setReport(result);
        setLoading(false);
      }
    });

    return () => controller.abort();
  }, [attempt]);

  function refresh() {
    setLoading(true);
    setReport(null);
    setAttempt((value) => value + 1);
  }

  const api = report?.api ?? 'unknown';
  const database = report?.database ?? 'unknown';
  const checkedAt = report?.checkedAt;

  return (
    <section className="status-panel" aria-labelledby="status-title">
      <div className="panel-heading">
        <div>
          <h2 id="status-title">Tu instalación</h2>
          <p>Comprobemos que todo esté conectado.</p>
        </div>
        <button
          className="check-button"
          type="button"
          disabled={loading}
          onClick={refresh}
        >
          {loading ? 'Comprobando…' : 'Volver a comprobar'}
        </button>
      </div>

      <dl className="service-list" aria-busy={loading}>
        <div className="service-row">
          <dt>Servicio de Auluniva</dt>
          <dd className="service-state" data-state={loading ? 'unknown' : api}>
            {loading ? 'Comprobando…' : labels[api]}
          </dd>
        </div>
        <div className="service-row">
          <dt>Base de datos</dt>
          <dd className="service-state" data-state={loading ? 'unknown' : database}>
            {loading ? 'Comprobando…' : labels[database]}
          </dd>
        </div>
      </dl>

      <p
        className="status-message"
        data-state={loading ? 'unknown' : database}
        role="status"
        aria-live="polite"
        aria-atomic="true"
      >
        {loading ? 'Se están comprobando los servicios.' : report?.message}
      </p>
      {checkedAt && (
        <p className="checked-at">
          Última comprobación del servidor:{' '}
          <time dateTime={checkedAt}>
            {new Intl.DateTimeFormat('es', {
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit',
            }).format(new Date(checkedAt))}
          </time>
        </p>
      )}
    </section>
  );
}
