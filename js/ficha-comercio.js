// ficha-comercio.js — Perfil público del establecimiento (PA-66 y PA-90).
// Requiere state.js y shared.js.

const dineroFicha = n => 'S/' + Number(n).toFixed(2);

function renderFichaComercio() {
    const nombreSel = state.comercioPublicoSel || state.comercio.nombre;
    const esPrincipal = nombreSel === state.comercio.nombre;

    const direccion = esPrincipal ? state.comercio.direccion : 'Jr. Las Flores 240, La Victoria';
    const categorias = esPrincipal ? (state.comercio.categorias || []) : ['Frutas', 'Verduras'];
    const b2bActivo = esPrincipal ? Boolean(state.comercio.b2b) : false;
    const ventana = esPrincipal ? obtenerVentanaComercio() : '18:00–20:00';
    const ofertasComercio = (state.ofertas || []).filter(o => o.store === nombreSel && Number(o.stock) > 0);
    const esFavorito = (state.favoritos || []).some(f => f.name === nombreSel);

    return `<p class="crumb">Inicio &gt; Descubrir &gt; ${nombreSel}</p>
        <div class="page-header" style="display:flex; justify-content:space-between; align-items:flex-start; gap:12px; flex-wrap:wrap; margin-bottom:16px;">
            <div>
                <h1>${nombreSel}</h1>
                <p class="subtitle">📍 ${direccion} · ⭐ 4.5 / 5 · Horario recojo: ${ventana}</p>
            </div>
            <button type="button" class="btn ${esFavorito ? '' : 'btn-outline'}" onclick="toggleFavoritoComercio('${nombreSel}', '${direccion}')">
                ${esFavorito ? '❤️ En favoritos' : '🤍 Guardar en favoritos'}
            </button>
        </div>

        <div class="box" style="margin-bottom:20px;">
            <div style="display:flex; flex-wrap:wrap; gap:8px; align-items:center; margin-bottom:10px;">
                <strong>Categorías del establecimiento:</strong>
                ${categorias.length
                    ? categorias.map(c => `<span class="zona-badge" style="float:none;">${c}</span>`).join('')
                    : '<span class="subtitle">Sin categorías asignadas</span>'}
            </div>
            <div>
                <strong>Modalidad mayorista:</strong>
                ${b2bActivo
                    ? `<span class="zona-badge" style="float:none; background:#f0fdf4; border-color:#bbf7d0; color:#166534;">📦 Venta por volumen (${(state.comercio.unidades || ['Jabas', 'Sacos', 'Cajas']).join(', ')})</span>`
                    : '<span class="subtitle">Solo venta minorista (B2C)</span>'}
            </div>
        </div>

        <div class="layout-grid">
            <div>
                <h2>Ofertas disponibles en este comercio</h2>
                ${ofertasComercio.length
                    ? `<div class="card-grid">${ofertasComercio.map(o => `
                        <div class="offer-card">
                            <div class="offer-img-placeholder"><span style="font-size:2.2rem">${o.icon}</span><small>${o.name}</small></div>
                            <div class="offer-tag">${o.type} · <span class="verde">${o.discount}</span></div>
                            <strong>${o.name}</strong>
                            <div class="offer-price">${dineroFicha(o.price)}</div>
                            <div class="offer-details">${o.stock} ${o.unit} disponibles · Recojo ${obtenerHorarioOferta(o)}</div>
                            <button class="btn-green" onclick="navigate('producto',{id:${o.id}})">Ver oferta</button>
                        </div>`).join('')}</div>`
                    : '<div class="alert">Este comercio no tiene ofertas activas en este momento.</div>'}
            </div>
            <aside class="aside-box">
                <h3 class="azul">Higiene y confianza</h3>
                <p>✓ Manipulación higiénica verificada</p>
                <p>✓ Empaques sellados y fechas visibles</p>
                <p>✓ Atención puntual en ventana ${ventana}</p>
                ${b2bActivo ? `<hr><button type="button" class="btn btn-outline btn-block" onclick="navigate('al-por-mayor')">Ver lotes al por mayor</button>` : ''}
                <div style="margin-top:10px;">
                    <button type="button" class="btn btn-outline btn-block" onclick="navigate('descubrir')">Volver a Descubrir</button>
                </div>
            </aside>
        </div>`;
}

function toggleFavoritoComercio(nombre, direccion) {
    const idx = state.favoritos.findIndex(f => f.name === nombre);
    if (idx !== -1) state.favoritos.splice(idx, 1);
    else state.favoritos.push({ id: Date.now(), name: nombre, address: direccion, rating: '4.5 / 5', activeOffers: 2 });
    guardarEstado();
    app.innerHTML = renderFichaComercio();
}

document.addEventListener('DOMContentLoaded', () => {
    renderHeader();
    app.innerHTML = renderFichaComercio();
});
