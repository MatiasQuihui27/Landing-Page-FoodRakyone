// producto-3.js — comportamiento de la pantalla "Detalle de oferta".
// Requiere state.js y shared.js (se cargan antes en el HTML).

const dinero = n => 'S/' + Number(n).toFixed(2);

function renderProducto(id) {
    const o = state.ofertas.find(x => x.id === id);
    if (!o) return `<p>Oferta no encontrada.</p><button class="btn" onclick="navigate('descubrir')">Volver a Descubrir</button>`;
    const ventana = obtenerHorarioOferta(o);
    const [hIni] = ventana.split('–');
    const horasOpciones = Array.from({ length: 17 }, (_, i) => String(i + 6).padStart(2, '0') + ':00');
    const sinStock = Number(o.stock) <= 0;

    return `<p class="crumb">Inicio> Descubrir> ${o.name}</p>
        <h1>${o.name}</h1>
        <p class="subtitle"><a href="#" onclick="state.comercioPublicoSel='${o.store}'; navigate('ficha-comercio'); return false;">${o.store}</a> · 4.5/5 · aprox. ${o.distance}</p>
        <div class="layout-grid"><div>
            <div class="offer-img-placeholder" style="height:180px"><span style="font-size:3rem">${o.icon}</span></div>
            <div class="product-detail-grid">
                <div class="price-box"><small>Precio original</small><br><s>${dinero(o.originalPrice)}</s></div>
                <div class="price-box"><small>Descuento</small><br><strong class="verde">${o.discount}</strong></div>
                <div class="price-box"><small>Precio remate</small><br><strong class="azul">${dinero(o.price)}</strong></div>
            </div>
            <p class="subtitle" style="margin-top:16px">Hoy 07/10 · Recojo ${ventana} · <span id="stock-disp">${o.stock}</span> ${o.unit} disponibles</p>
            <p><button type="button" class="btn btn-outline" onclick="state.comercioPublicoSel='${o.store}'; navigate('ficha-comercio')">Ver perfil público del comercio</button></p>
        </div><aside class="sidebar-box"><h3 class="azul">Resumen de reserva</h3>
            ${sinStock ? `<div class="alert error">Esta oferta no tiene stock disponible en este momento.</div>` : `
            <div class="form-group"><label for="qty">Cantidad</label>
                <select id="qty" onchange="document.getElementById('tot').textContent=(this.value*${o.price}).toFixed(2)">
                    ${Array.from({ length: Math.min(o.stock, 5) }, (_, i) => `<option>${i + 1}</option>`).join('')}</select></div>
            <div class="form-group"><label for="hora-recojo">Hora estimada de recojo (ventana ${ventana})</label>
                <select id="hora-recojo">
                    ${horasOpciones.map(hr => `<option value="${hr}" ${hr === hIni ? 'selected' : ''}>${hr}</option>`).join('')}
                </select></div>
            <div id="reserva-error" class="alert error" hidden></div>
            <p><b>Total: S/<span id="tot">${o.price}</span></b></p>
            <button class="btn-green btn-block" style="margin-top:12px" onclick="reservar(${o.id})">Confirmar reserva</button>
            <small>Recojo presencial en el local dentro de ${ventana}</small>`}
        </aside></div>`;
}

function reservar(id) {
    const o = state.ofertas.find(x => x.id === id);
    if (!o || Number(o.stock) <= 0) return;

    const ventana = obtenerHorarioOferta(o);
    const horaSel = document.getElementById('hora-recojo').value;
    const errBox = document.getElementById('reserva-error');

    if (!validarHoraDentroDeVentana(horaSel, ventana)) {
        errBox.textContent = `⚠️ Horario fuera de rango: el comercio solo permite recojos entre ${ventana}.`;
        errBox.hidden = false;
        return;
    }
    errBox.hidden = true;

    const n = +document.getElementById('qty').value;
    o.stock = Math.max(0, Number(o.stock) - n);
    const invItem = (state.inventario || []).find(i => i.id === id);
    if (invItem) invItem.stock = o.stock;

    const codigo6 = String(Math.floor(100000 + Math.random() * 900000));
    const ref = `R-${1045 + state.reservas.length}`;
    const recojoTxt = `Hoy · ${ventana} (estimado ${horaSel})`;

    state.reservas.push({
        ofertaId: o.id,
        referencia: ref,
        nombre: o.name,
        store: o.store,
        n,
        total: n * o.price,
        recojo: recojoTxt,
        codigo: codigo6
    });

    if (o.store === state.comercio.nombre) {
        state.reservasComercio.unshift({
            ref,
            consumidor: state.user.nombre || 'Consumidor',
            telefono: state.user.telefono || '912 345 678',
            producto: o.name,
            cantidad: n,
            unidad: o.unit || 'packs',
            total: n * o.price,
            fecha: '07/10/2026',
            ventana,
            limite: ventana.split('–')[1] || '20:00',
            codigo: codigo6,
            estado: 'pendiente'
        });
    }

    navigate('reservas');
}

document.addEventListener('DOMContentLoaded', () => {
    renderHeader();
    app.innerHTML = renderProducto(3);
});
