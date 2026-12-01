// login-consumidor-error.js — comportamiento de la pantalla "Iniciar sesión - Credenciales incorrectas".
// Requiere state.js y shared.js (se cargan antes en el HTML).

function handleLogin(e) {
    e.preventDefault();

    const correo = document.getElementById('login-email').value.trim().toLowerCase();
    const contraseña = document.getElementById('login-pass').value;
    const correoRegistrado = String(state.user.correo || '').trim().toLowerCase();
    state.role = 'consumidor';
    state.loginEmail = correo;
    if (correo !== correoRegistrado || contraseña !== '1234') {
        state.loggedIn = false;
        navigate('login', { role: 'consumidor', error: true });
        return;
    }
    state.loggedIn = true;
    cargarPreferenciaRadio(); // HU-09: aplica el radio que el usuario guardó en su cuenta
    state.loginEmail = '';
    navigate('descubrir');
}

document.addEventListener('DOMContentLoaded', () => {
    state.role = 'consumidor';
    if (state.loginEmail) document.getElementById('login-email').value = state.loginEmail;
    renderHeader();
});