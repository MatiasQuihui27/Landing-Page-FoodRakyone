// mapa.js — comportamiento de la pantalla "Mapa".
//   HU-02: ofertas cercanas a "Mi ubicación", con distancia y marcadores en el mapa.
//   HU-09: radio de búsqueda con control deslizante; al soltarlo se actualizan mapa y lista, y se guarda en la cuenta.
// Requiere state.js y shared.js (se cargan antes en el HTML).

const dinero = n => 'S/' + Number(n).toFixed(2);

// Imagen base de cada estado y dónde está el centro de búsqueda dentro de ella (fx, fy = fracción del ancho y alto).
const MAPAS = {
    zona: { src: '../assets/images/mapa-limpio.png', alt: 'Mapa de ofertas cercanas', iw: 2250, ih: 1160, fx: 0.5, fy: 0.5 },
    ubicacion: { src: '../assets/images/mapa-limpio.png', alt: 'Mapa de mi ubicación', iw: 1691, ih: 930, fx: 0.5032, fy: 0.4811 }
};

// Dirección (grados) en que se dibuja cada comercio alrededor del centro; la distancia sale de la propia oferta.
const ANGULO_COMERCIO = {
    'Bodega San Luis': 205, 'Frutería El Sol': 330, 'Panadería La Esquina': 75,
    'Sabor Criollo': 150, 'Minimarket Los Andes': 290
};
const anguloDe = tienda => ANGULO_COMERCIO[tienda]
    ?? [...tienda].reduce((a, c) => a + c.charCodeAt(0), 0) % 360;

let ubicacionActiva = false;

function renderMapa() {
    return `<p class="crumb">Inicio> Mapa</p><h1>Mapa de excedentes</h1>
        <p class="subtitle" id="mapa-subtitulo"></p>
        ${renderControlRadio()}
        <div class="placeholder-graphic mapa mapa-interactivo" id="mapa-contenedor">
            <img src="${MAPAS.zona.src}" alt="${MAPAS.zona.alt}" class="mapa-img" id="imagen-mapa">
            <div class="mapa-radio" id="mapa-radio" aria-hidden="true"></div>
            <span class="mapa-centro" id="mapa-centro" title="Av. Canadá 100, La Victoria" aria-hidden="true"></span>
            <div class="mapa-pines" id="mapa-pines"></div>
        </div>
        <p class="mapa-resumen" id="mapa-resumen"></p>
        <button type="button" class="btn" style="width: 100%;" id="btn-mi-ubicacion">Mi ubicación</button>
        <br><br>
        <div class="card-grid" id="ofertas-cercanas" hidden></div>`;
}

function filtradas() {
    const b = state.busqueda, q = b.q.toLowerCase();

    return state.ofertas
        .filter(o => o.name.toLowerCase().includes(q) && (!b.cats.length || b.cats.includes(o.cat)) && parseFloat(o.distance) <= b.radio)
        .sort((a, c) => b.orden === 'precio' ? a.price - c.price : parseInt(a.discount) - parseInt(c.discount));
}

const tarjetaMapa = o => `<div class="offer-card" data-tienda="${o.store}"><strong>📍 ${o.store}</strong>
    <small>${o.name} · ${o.distance} · ${dinero(o.price)}</small>
    <button class="btn-outline" onclick="navigate('producto',{id:${o.id}})">Ver oferta</button></div>`;

// CA02: una sola función repinta todo lo que depende del radio (textos, círculo del mapa, marcadores y lista).
function actualizarResultados() {
    const r = state.busqueda.radio, lista = filtradas(), n = lista.length, s = n === 1 ? '' : 's';
    const tiendas = new Set(lista.map(o => o.store)).size;

    document.getElementById('mapa-subtitulo').textContent =
        `Comercios con ofertas a ${r} km o menos de Av. Canadá 100, La Victoria.`;
    document.getElementById('mapa-resumen').textContent = n
        ? `${n} oferta${s} de ${tiendas} comercio${tiendas === 1 ? '' : 's'} dentro de ${r} km.`
        : `No hay ofertas dentro de ${r} km. Amplía el radio para ver más.`;
    document.getElementById('ofertas-cercanas').innerHTML = n
        ? lista.map(tarjetaMapa).join('')
        : `<div class="alert">No encontramos ofertas dentro de ${r} km. Mueve el deslizador para ampliar el radio.</div>`;

    dibujarMapa(lista);
}

// Círculo del radio y marcadores, en píxeles, según el tamaño real de la caja del mapa.
function dibujarMapa(lista = filtradas()) {
    const caja = document.getElementById('mapa-contenedor');
    if (!caja || !caja.clientWidth) return;
    const m = ubicacionActiva ? MAPAS.ubicacion : MAPAS.zona, W = caja.clientWidth, H = caja.clientHeight;
    const esc = Math.max(W / m.iw, H / m.ih);                      // object-fit: cover
    const cx = (W - m.iw * esc) / 2 + m.fx * m.iw * esc, cy = (H - m.ih * esc) / 2 + m.fy * m.ih * esc;
    const pxKm = H * 0.09, r = state.busqueda.radio;               // 5 km = círculo del 90 % de la altura

    const circulo = document.getElementById('mapa-radio');
    Object.assign(circulo.style, { left: cx + 'px', top: cy + 'px', width: 2 * r * pxKm + 'px', height: 2 * r * pxKm + 'px' });
    const centro = document.getElementById('mapa-centro');
    Object.assign(centro.style, { left: cx + 'px', top: cy + 'px' });
    centro.hidden = true;                               // con "Mi ubicación" la imagen ya trae el punto azul

    const pines = document.getElementById('mapa-pines');
    if (!ubicacionActiva) { pines.innerHTML = ''; return; }
    const porTienda = new Map();
    lista.forEach(o => porTienda.set(o.store, [...(porTienda.get(o.store) || []), o]));
    pines.innerHTML = [...porTienda].map(([tienda, ofs]) => {
        const d = parseFloat(ofs[0].distance), a = anguloDe(tienda) * Math.PI / 180;
        const x = cx + d * pxKm * Math.cos(a), y = cy + d * pxKm * Math.sin(a), n = ofs.length;
        return `<button type="button" class="mapa-pin" data-tienda="${tienda}" style="left:${x}px;top:${y}px"
            aria-label="${tienda}: ${n} oferta${n === 1 ? '' : 's'} a ${ofs[0].distance}">📍</button>`;
    }).join('');
}

function resaltarTienda(tienda) {
    const tarjetas = [...document.querySelectorAll('#ofertas-cercanas .offer-card')];
    tarjetas.forEach(t => t.classList.toggle('resaltada', t.dataset.tienda === tienda));
    const primera = tarjetas.find(t => t.dataset.tienda === tienda);
    if (primera) primera.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}

function mostrarMiUbicacion() {
    const imagen = document.getElementById('imagen-mapa');
    const ofertas = document.getElementById('ofertas-cercanas');
    ubicacionActiva = true;

    if (imagen) {
        imagen.src = MAPAS.ubicacion.src;
        imagen.alt = MAPAS.ubicacion.alt;
    }

    if (ofertas) {
        ofertas.hidden = false;
    }
    dibujarMapa();
}

document.addEventListener('DOMContentLoaded', () => {
    renderHeader();
    app.innerHTML = renderMapa();
    iniciarControlRadio(actualizarResultados);          // al soltar el deslizador → actualizarResultados()
    document.getElementById('btn-mi-ubicacion').addEventListener('click', mostrarMiUbicacion);
    document.getElementById('mapa-pines').addEventListener('click', e => {
        const pin = e.target.closest('.mapa-pin');
        if (pin) resaltarTienda(pin.dataset.tienda);
    });
    actualizarResultados();
    new ResizeObserver(() => dibujarMapa()).observe(document.getElementById('mapa-contenedor'));
});
