export function superposiciones() {
  if (window.top !== window || window.demoVideo) return;
  const leer = (clave, defecto) => {
    try {
      return JSON.parse(sessionStorage.getItem(clave)) ?? defecto;
    } catch {
      return defecto;
    }
  };
  const guardar = (clave, valor) => {
    try {
      sessionStorage.setItem(clave, JSON.stringify(valor));
    } catch {
      return;
    }
  };
  const estado = {
    texto: leer('demoSubtitulo', ''),
    punto: leer('demoCursor', { x: 760, y: 620 }),
  };
  let capa;
  let cursor;
  let subtitulo;
  let tecla;
  let ocultarTecla;

  const crear = (estilo, padre) => {
    const elemento = document.createElement('div');
    elemento.style.cssText = estilo;
    padre.appendChild(elemento);
    return elemento;
  };

  const elevar = () => {
    if (!capa?.isConnected) return;
    try {
      capa.hidePopover();
      capa.showPopover();
    } catch {
      return;
    }
  };

  const pintar = () => {
    if (!capa) return;
    cursor.style.transform = `translate(${estado.punto.x}px, ${estado.punto.y}px)`;
    subtitulo.textContent = estado.texto;
    subtitulo.style.display = estado.texto ? 'block' : 'none';
  };

  const montar = () => {
    if (capa?.isConnected || !document.documentElement) return;
    capa = document.createElement('div');
    capa.setAttribute('popover', 'manual');
    capa.setAttribute('aria-hidden', 'true');
    capa.style.cssText =
      'position:fixed;inset:0;width:100vw;height:100vh;max-width:none;max-height:none;margin:0;padding:0;border:0;background:transparent;overflow:hidden;pointer-events:none;';
    subtitulo = crear(
      'position:absolute;left:50%;bottom:20px;transform:translateX(-50%);white-space:nowrap;padding:12px 26px;border-radius:999px;background:rgba(22,22,24,.92);color:#fff;font:600 21px/1.3 "Segoe UI",system-ui,sans-serif;box-shadow:0 10px 30px rgba(0,0,0,.25);',
      capa,
    );
    tecla = crear(
      'position:absolute;right:36px;bottom:92px;min-width:78px;height:78px;padding:0 20px;border-radius:18px;background:#fff;color:#161618;border:2px solid #161618;border-bottom-width:7px;font:700 36px/70px "Segoe UI",system-ui,sans-serif;text-align:center;box-shadow:0 12px 30px rgba(0,0,0,.28);display:none;',
      capa,
    );
    cursor = crear('position:absolute;left:0;top:0;width:0;height:0;', capa);
    const flecha = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    flecha.setAttribute('width', '28');
    flecha.setAttribute('height', '32');
    flecha.setAttribute('viewBox', '0 0 28 32');
    flecha.style.cssText =
      'position:absolute;left:-3px;top:-2px;filter:drop-shadow(0 2px 3px rgba(0,0,0,.45));';
    const trazo = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    trazo.setAttribute('d', 'M3 2 L3 26 L9.5 20.5 L14 30 L19 27.8 L14.6 18.6 L23 18 Z');
    trazo.setAttribute('fill', '#161618');
    trazo.setAttribute('stroke', '#fff');
    trazo.setAttribute('stroke-width', '2');
    flecha.appendChild(trazo);
    cursor.appendChild(flecha);
    document.documentElement.appendChild(capa);
    capa.showPopover();
    const margen = document.createElement('style');
    margen.textContent =
      'dialog[open]::after{content:"";display:block;flex:0 0 96px;min-height:96px}';
    document.documentElement.appendChild(margen);
    pintar();
  };

  const resaltar = (x, y) => {
    if (!capa) return;
    const onda = crear(
      `position:absolute;left:${x - 28}px;top:${y - 28}px;width:56px;height:56px;border-radius:50%;background:rgba(255,196,0,.5);border:3px solid #ffb300;box-sizing:border-box;`,
      capa,
    );
    onda.animate(
      [
        { transform: 'scale(.3)', opacity: 1 },
        { transform: 'scale(1.25)', opacity: 0 },
      ],
      { duration: 650, easing: 'ease-out' },
    ).onfinish = () => onda.remove();
    capa.appendChild(cursor);
  };

  window.demoVideo = {
    subtitulo(texto) {
      estado.texto = texto;
      guardar('demoSubtitulo', texto);
      montar();
      pintar();
    },
    tecla(nombre) {
      montar();
      tecla.textContent = nombre;
      tecla.style.display = 'block';
      clearTimeout(ocultarTecla);
      ocultarTecla = setTimeout(() => (tecla.style.display = 'none'), 1100);
    },
    elevar,
  };

  window.addEventListener(
    'mousemove',
    (evento) => {
      estado.punto = { x: evento.clientX, y: evento.clientY };
      guardar('demoCursor', estado.punto);
      pintar();
    },
    true,
  );
  window.addEventListener('mousedown', (evento) => resaltar(evento.clientX, evento.clientY), true);

  const iniciar = () => {
    montar();
    new MutationObserver((cambios) => {
      if (!capa.isConnected) montar();
      if (cambios.some((c) => c.target.nodeName === 'DIALOG' && c.target.open)) elevar();
    }).observe(document.documentElement, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['open'],
    });
  };
  if (document.readyState === 'loading')
    document.addEventListener('DOMContentLoaded', iniciar, { once: true });
  else iniciar();
}

export async function desplazarHasta(elemento, forzar) {
  const contenedor = (() => {
    for (let actual = elemento.parentElement; actual; actual = actual.parentElement) {
      if (actual === document.body || actual === document.documentElement) break;
      const { overflowY } = getComputedStyle(actual);
      if (/(auto|scroll)/.test(overflowY) && actual.scrollHeight > actual.clientHeight + 4)
        return actual;
    }
    return document.scrollingElement;
  })();
  const caja = elemento.getBoundingClientRect();
  const raizPagina = contenedor === document.scrollingElement;
  const marco = raizPagina ? { top: 0, bottom: innerHeight } : contenedor.getBoundingClientRect();
  const visible = caja.top >= marco.top + 70 && caja.bottom <= marco.bottom - 100;
  if (visible && forzar === false) return;
  const alto = marco.bottom - marco.top;
  const centrado = caja.height > alto * 0.6 ? 90 : (alto - caja.height) * 0.42;
  const margen = typeof forzar === 'number' ? forzar : centrado;
  const inicio = contenedor.scrollTop;
  const maximo = contenedor.scrollHeight - contenedor.clientHeight;
  const destino = Math.max(0, Math.min(maximo, inicio + caja.top - marco.top - margen));
  const distancia = destino - inicio;
  if (Math.abs(distancia) < 4) return;
  const duracion = Math.min(1700, 500 + Math.abs(distancia) * 0.7);
  const previo = contenedor.style.scrollBehavior;
  contenedor.style.scrollBehavior = 'auto';
  await new Promise((resolver) => {
    const arranque = performance.now();
    const paso = (ahora) => {
      const t = Math.min(1, (ahora - arranque) / duracion);
      const suave = t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
      contenedor.scrollTop = inicio + distancia * suave;
      if (t < 1) requestAnimationFrame(paso);
      else resolver();
    };
    requestAnimationFrame(paso);
  });
  contenedor.style.scrollBehavior = previo;
}

export async function desplazarAlFinal(elemento) {
  let contenedor = elemento;
  while (
    contenedor &&
    !(
      contenedor.scrollWidth > contenedor.clientWidth + 4 &&
      /(auto|scroll)/.test(getComputedStyle(contenedor).overflowX)
    )
  )
    contenedor = contenedor.parentElement;
  if (!contenedor) return;
  const inicio = contenedor.scrollLeft;
  const distancia = contenedor.scrollWidth - contenedor.clientWidth - inicio;
  await new Promise((resolver) => {
    const arranque = performance.now();
    const paso = (ahora) => {
      const t = Math.min(1, (ahora - arranque) / 1400);
      contenedor.scrollLeft = inicio + distancia * t * t * (3 - 2 * t);
      if (t < 1) requestAnimationFrame(paso);
      else resolver();
    };
    requestAnimationFrame(paso);
  });
}
