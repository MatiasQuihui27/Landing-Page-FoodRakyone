// al-por-mayor.js — comportamiento de la pantalla "Al por mayor".
// Requiere state.js y shared.js (se cargan antes en el HTML).

const dinero = n => 'S/' + Number(n).toFixed(2);

function renderMayorista() {
    const lotesBase = [
        { name: 'Jaba de tomates', icon: '🍅', total: 45, detalle: '3 jabas', local: state.comercio.nombre, caducidad: '09/10' },
        { name: 'Saco de papa', icon: '🥔', total: 60, detalle: '2 sacos', local: state.comercio.nombre, caducidad: '10/10' },
        { name: 'Caja de yogures', icon: '🥛', total: 38, detalle: '5 cajas', local: state.comercio.nombre, caducidad: '09/10' }
    ];

    const lotesNuevos = (state.lotes || []).map(l => ({
        name: l.name,
        icon: l.cat === 'Verduras' ? '🥬' : l.cat === 'Frutas' ? '🍎' : l.cat === 'Lácteos' ? '🥛' : '📦',
        total: Number(l.total),
        detalle: `${l.cantidad} ${String(l.unidad).toLowerCase()} (S/${Number(l.precio).toFixed(2)} c/u)`,
        local: l.local || state.comercio.nombre,
        caducidad: l.caducidad || '09/10'
    }));

    const todos = [...lotesNuevos, ...lotesBase];

    return `<p class="crumb">Inicio> Al por mayor</p><h1>Al por mayor</h1>
        <p class="subtitle">Lotes en jabas, sacos y cajas para comercios minoristas.</p>
        <div class="card-grid">${todos.map(l => `<div class="offer-card">
            <div class="offer-tag"><span class="verde">📦 Venta por volumen</span></div>
            <span style="font-size:2rem">${l.icon}</span>
            <strong>${l.name}</strong>
            <div class="offer-price">${dinero(l.total)} total</div>
            <small>${l.local} · ${l.detalle} disponibles · Cad. ${l.caducidad}</small>
        </div>`).join('')}</div>
        ${state.role === 'comerciante' ? `<div class="btn-group"><button class="btn" onclick="navigate('categorias-comercio')">Configurar venta por volumen</button></div>` : ''}`;
}

document.addEventListener('DOMContentLoaded', () => {
    renderHeader();
    app.innerHTML = renderMayorista();
});
