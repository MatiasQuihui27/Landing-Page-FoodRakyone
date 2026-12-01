// state.js — estado global de la app (simula la base de datos en memoria).
// Se guarda en sessionStorage para conservarlo al pasar de una página a otra.

const state = {
    role: 'consumidor', // 'consumidor' | 'comerciante'
    loggedIn: false,
    user: {
        nombre: 'Ana Torres',
        correo: 'ana.torres@correo.pe',
        telefono: '912 345 678',
        intereses: ['Pan', 'Lácteos']
    },
    comercio: {
        nombre: 'Bodega San Luis',
        direccion: 'Av. Canadá 120, La Victoria',
        telefono: '987 654 321',
        rubro: 'Bodega / minimarket',
        correo: 'local@sanluis.pe',
        categorias: ['Panadería', 'Lácteos'],
        b2b: true,
        unidades: ['Jabas', 'Sacos', 'Cajas']
    },
    tutorialStep: 1,

    searchQuery: '',
    ofertas: [
        { id: 1, name: 'Pack de pan', type: 'Última oportunidad', discount: '-50%', price: '10.00', originalPrice: '20.00', store: 'Bodega San Luis', distance: '0.4 km', stock: 8, icon: '🍞' },
        { id: 2, name: 'Leche sellada 1 L', type: 'Empaque sellado', discount: '-50%', price: '4.00', originalPrice: '8.00', store: 'Bodega San Luis', distance: '0.4 km', stock: 6, icon: '🥛' },
        { id: 3, name: 'Bolsa de frutas', type: 'Frutas', discount: '-60%', price: '6.00', originalPrice: '15.00', store: 'Frutería El Sol', distance: '0.8 km', stock: 4, icon: '🍎' }
    ],
    favoritos: [
        { id: 101, name: 'Bodega San Luis', address: 'Av. Canadá 120, La Victoria', rating: '4.5 / 5', activeOffers: 2 }
    ]
};

state.ofertas.forEach(o => { o.cat = o.cat || ['Panadería', 'Lácteos', 'Frutas'][o.id - 1]; o.unit = o.unit || ['packs', 'unidades', 'bolsas'][o.id - 1]; });
state.busqueda = { q: '', cats: [], orden: 'precio', radio: 1 };
state.reservas = [];

// ---------- HU-09: radio de búsqueda por geolocalización ----------
// Ofertas de comercios más lejanos (1.6 a 3.8 km): con ellas el deslizador cambia de verdad lo que se ve.
// Con el radio por defecto (1 km) el consumidor sigue viendo solo las 3 ofertas originales.
const OFERTAS_LEJANAS = [
    { id: 4, name: 'Panes surtidos', type: 'Última oportunidad', discount: '-40%', price: '9.00', originalPrice: '15.00', store: 'Panadería La Esquina', distance: '1.6 km', stock: 5, icon: '🥐', cat: 'Panadería', unit: 'bolsas' },
    { id: 5, name: 'Menú del día', type: 'Preparado en el día', discount: '-50%', price: '7.00', originalPrice: '14.00', store: 'Sabor Criollo', distance: '2.4 km', stock: 7, icon: '🍲', cat: 'Comida preparada', unit: 'porciones' },
    { id: 6, name: 'Yogur natural 1 L', type: 'Empaque sellado', discount: '-45%', price: '5.50', originalPrice: '10.00', store: 'Minimarket Los Andes', distance: '3.8 km', stock: 9, icon: '🥛', cat: 'Lácteos', unit: 'unidades' }
];
OFERTAS_LEJANAS.forEach(o => state.ofertas.push({ ...o }));

const RADIO = { min: 0.5, max: 5, paso: 0.5, porDefecto: 1 };
const BD_KEY = 'foodrakyone-bd'; // "base de datos" simulada: localStorage sobrevive al cierre de sesión y del navegador

// Flujo 4 — inventario del comercio (fuente de verdad del lado comerciante).
// Las ofertas ACTIVAS se reflejan en state.ofertas, que es lo que ve el consumidor (ver js/f4-comun.js).
state.inventario = [
    { id: 1, canal: 'B2C', estado: 'activa', name: 'Pack de pan', cat: 'Panadería', price: '10.00', originalPrice: '20.00', stock: 8, unit: 'packs', fecha: '07/10', ini: '18:00', fin: '20:00', caducidad: '09/10', empaque: 'Empaque original sellado' },
    { id: 2, canal: 'B2C', estado: 'activa', name: 'Leche sellada 1 L', cat: 'Lácteos', price: '4.00', originalPrice: '8.00', stock: 6, unit: 'unidades', fecha: '07/10', ini: '18:00', fin: '20:00', caducidad: '10/10', empaque: 'Empaque original sellado' }
];
state.lotes = [];
state.ofertaSel = null;
state.borrador = null;
state.horarios = Object.fromEntries(['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'].map(d => [d, { ini: '18:00', fin: '20:00' }]));

try {
    const guardado = JSON.parse(sessionStorage.getItem('foodrakyone-state') || 'null');
    if (guardado) Object.assign(state, guardado);
} catch (e) { }

// Sesiones guardadas antes de HU-09 no traen las ofertas 4-6: se agregan sin tocar el resto del estado.
OFERTAS_LEJANAS.forEach(d => { if (!state.ofertas.some(o => o.id === d.id)) state.ofertas.push({ ...d }); });

function leerBD() {
    try {
        const bd = JSON.parse(localStorage.getItem(BD_KEY) || 'null');
        return bd && typeof bd === 'object' && bd.preferencias ? bd : { preferencias: {} };
    } catch (e) { return { preferencias: {} }; }
}

function claveUsuario() { return String(state.user.correo || '').trim().toLowerCase(); }

// Acepta cualquier valor y devuelve un radio válido: dentro de [min, max] y múltiplo del paso.
function normalizarRadio(v) {
    const n = parseFloat(v);
    if (!isFinite(n)) return RADIO.porDefecto;
    const ajustado = Math.round(n / RADIO.paso) * RADIO.paso;
    return Math.min(RADIO.max, Math.max(RADIO.min, ajustado));
}

// CA03: guarda la preferencia del usuario. Devuelve false si el navegador bloquea el almacenamiento.
function guardarPreferenciaRadio(km) {
    try {
        const bd = leerBD(), k = claveUsuario();
        bd.preferencias[k] = { ...bd.preferencias[k], radio: normalizarRadio(km) };
        localStorage.setItem(BD_KEY, JSON.stringify(bd));
        return true;
    } catch (e) { return false; }
}

// Escenario 2: al iniciar sesión se carga el radio guardado (o 1 km si el usuario nunca lo cambió).
function cargarPreferenciaRadio() {
    const guardado = leerBD().preferencias[claveUsuario()];
    state.busqueda.radio = normalizarRadio(guardado ? guardado.radio : RADIO.porDefecto);
    guardarEstado();
}

// CA02: aplica el nuevo radio a la búsqueda en curso y lo persiste.
function establecerRadio(km) {
    state.busqueda.radio = normalizarRadio(km);
    guardarEstado();
    return guardarPreferenciaRadio(state.busqueda.radio);
}

function guardarEstado() {
    try { sessionStorage.setItem('foodrakyone-state', JSON.stringify(state)); } catch (e) { }
}
window.addEventListener('pagehide', guardarEstado);


// ---------- Sincronización dinámica para PA-57, PA-66, PA-69, PA-77, PA-78, PA-81, PA-82, PA-84, PA-87, PA-90 ----------
if (!state.reservasComercio) {
    state.reservasComercio = [
        { ref: 'R-1042', consumidor: 'Ana Torres', telefono: '912 345 678', producto: 'Pack de pan', cantidad: 2, unidad: 'packs', total: 20.00, fecha: '07/10/2026', ventana: '18:00–20:00', limite: '20:00', codigo: '482731', estado: 'pendiente' },
        { ref: 'R-1044', consumidor: 'Luis Pérez', telefono: '988 111 222', producto: 'Leche sellada 1 L', cantidad: 1, unidad: 'unidad', total: 4.00, fecha: '07/10/2026', ventana: '18:00–20:00', limite: '20:00', codigo: '591024', estado: 'pendiente' }
    ];
}
if (!state.historialComercio) {
    state.historialComercio = [
        { ref: 'R-1041', consumidor: 'Elena Ruiz', producto: 'Leche sellada', cantidad: 1, unidad: 'unidad', total: 4.00, fecha: '07/10/2026, 18:00', codigo: '330192', estado: 'cancelada' },
        { ref: 'R-1040', consumidor: 'Ana Torres', producto: 'Pack de pan', cantidad: 3, unidad: 'packs', total: 30.00, fecha: '06/10/2026, 19:00', codigo: '774120', estado: 'recogida' },
        { ref: 'R-1038', consumidor: 'Mario Díaz', producto: 'Pack de pan', cantidad: 3, unidad: 'packs', total: 30.00, fecha: '05/10/2026, 19:15', codigo: '619845', estado: 'recogida' }
    ];
}
if (!state.metricasComercio) {
    state.metricasComercio = { capital: 60.00, unidades: 6 };
}

function obtenerVentanaComercio() {
    const h = state.horarios && state.horarios['Miércoles'] ? state.horarios['Miércoles'] : { ini: '18:00', fin: '20:00' };
    return `${h.ini}–${h.fin}`;
}

function obtenerHorarioOferta(o) {
    if (o && o.ini && o.fin) return `${o.ini}–${o.fin}`;
    if (o && o.store === state.comercio.nombre) return obtenerVentanaComercio();
    return '18:00–20:00';
}

function validarHoraDentroDeVentana(horaSel, ventanaStr) {
    const [ini, fin] = String(ventanaStr || '18:00–20:00').split('–');
    return horaSel >= ini && horaSel <= fin;
}
