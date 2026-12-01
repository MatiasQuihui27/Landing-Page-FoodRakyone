// shared.js — navegación entre páginas, cabecera y cierre de sesión.
// Se carga en TODAS las pantallas, después de state.js.

const app = document.getElementById('app');
const PRIVADAS = ['descubrir', 'resultados', 'filtros', 'mapa', 'reservas', 'al-por-mayor', 'producto', 'favoritos', 'ficha-comercio'];

// Devuelve el archivo HTML que corresponde a una vista (y sus estados de error).
function pageFor(view, p = {}) {
    const err = p.error ? '-error' : '';

    let file;
    if (view === 'welcome') file = 'index.html';
    else if (view === 'login') file = `login-${p.role || state.role}${err}.html`;
    else if (view === 'recuperar') file = p.step === 2 ? 'recuperar-enviado.html' : `recuperar${err}.html`;
    else if (view === 'producto') file = `producto-${p.id}.html`;
    else file = `${view}${err}.html`;

    // Obtiene la ruta base del proyecto (funciona en Live Server y en GitHub Pages)
    const base = location.pathname.replace(/\/(pages|js)\/.*$/, '').replace(/\/[^/]*\.html$/, '');
    return `${base}/pages/${file}`;
}

function navigate(view, params = {}) {
    if (view === 'inicio') view = state.loggedIn ? 'descubrir' : 'welcome';
    if (view === 'perfil') view = state.role === 'consumidor' ? 'perfil-consumidor' : 'datos-local';
    if (PRIVADAS.includes(view) && !state.loggedIn) { view = 'login'; params = { role: state.role }; }
    guardarEstado();
    location.href = pageFor(view, params);
}

function logout() {
    state.loggedIn = false;
    // El radio elegido ya quedó guardado en la cuenta (HU-09); en el próximo inicio de sesión se vuelve a cargar.
    state.busqueda = { q: '', cats: [], orden: 'precio', radio: RADIO.porDefecto };
    navigate('welcome');
}

// La cabecera y la barra inferior ya están en cada HTML; aquí solo se muestran u ocultan.
function renderHeader() {
    const on = state.loggedIn;
    ['menu', 'lnk-notif', 'lnk-cuenta', 'bottom-nav'].forEach(id => { document.getElementById(id).hidden = !on; });
    const v = document.body.dataset.view;
    const activa = ['resultados', 'filtros', 'producto', 'ficha-comercio'].includes(v) ? 'descubrir'
        : ['perfil-consumidor', 'datos-local', 'editar-perfil'].includes(v) ? 'perfil' : v;
    document.querySelectorAll('[data-v]').forEach(a => a.classList.toggle('active', a.dataset.v === activa));
}

// ---------- HU-09: control deslizante del radio de búsqueda ----------
const fmtKm = n => `${n} km`;

function renderControlRadio() {
    const r = state.busqueda.radio;
    return `<div class="radio-control" id="radio-control">
        <div class="radio-control__cabecera">
            <label for="radio-slider">Radio de búsqueda</label>
            <output id="radio-valor" for="radio-slider">${fmtKm(r)}</output>
        </div>
        <input type="range" id="radio-slider" min="${RADIO.min}" max="${RADIO.max}" step="${RADIO.paso}" value="${r}" aria-valuetext="${fmtKm(r)}">
        <div class="radio-control__escala" aria-hidden="true"><span>${fmtKm(RADIO.min)}</span><span>${fmtKm(RADIO.max)}</span></div>
        <p class="radio-control__estado" id="radio-estado" role="status" aria-live="polite">Se guarda en tu cuenta para tus próximas sesiones.</p>
    </div>`;
}

// CA01: mientras se arrastra solo cambia el número; CA02: al soltar (evento "change") se aplica,
// se guarda (CA03) y se avisa con onSoltar(km) para que la pantalla actualice mapa y lista.
function iniciarControlRadio(onSoltar) {
    const slider = document.getElementById('radio-slider');
    if (!slider) return;
    const valor = document.getElementById('radio-valor'), estado = document.getElementById('radio-estado');
    const mostrar = km => { valor.textContent = fmtKm(km); slider.setAttribute('aria-valuetext', fmtKm(km)); };
    slider.addEventListener('input', () => mostrar(slider.value));
    slider.addEventListener('change', () => {
        const guardado = establecerRadio(slider.value);
        mostrar(state.busqueda.radio);
        estado.textContent = guardado
            ? `Radio guardado: ${fmtKm(state.busqueda.radio)}.`
            : 'No se pudo guardar tu preferencia en este navegador; solo se aplicará en esta sesión.';
        if (onSoltar) onSoltar(state.busqueda.radio);
    });
}
