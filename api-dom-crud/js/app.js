const url = "https://jsonplaceholder.typicode.com/users";

const boton = document.querySelector("#btnCargar");
const contenedor = document.querySelector("#usuarios");
const totalUsuarios = document.querySelector("#totalUsuarios");
const estado = document.querySelector("#estado");
const idUsuario = document.querySelector("#idUsuario");
const btnBuscar = document.querySelector("#btnBuscar");
const btnLimpiar = document.querySelector("#btnLimpiar");
const formUsuario = document.querySelector("#formUsuario");
const camposUsuario = document.querySelector("#camposUsuario");
const tituloFormulario = document.querySelector("#tituloFormulario");
const detalleFormulario = document.querySelector("#detalleFormulario");
const btnGuardar = document.querySelector("#btnGuardar");
const btnCancelar = document.querySelector("#btnCancelar");
const nombre = document.querySelector("#nombre");
const nombreUsuario = document.querySelector("#nombreUsuario");
const email = document.querySelector("#email");
const telefono = document.querySelector("#telefono");
const ciudad = document.querySelector("#ciudad");
const sitioWeb = document.querySelector("#sitioWeb");
const errorFormulario = document.querySelector("#errorFormulario");
const camposValidacion = [nombre, nombreUsuario, email, telefono, ciudad, sitioWeb];

let usuarios = [];
let usuarioSeleccionado = null;
let cargado = false;
let ocupado = false;
let siguienteIdLocal = 11;
const cambios = {};
let idsLocales = [];
const idsEliminados = [];

boton.addEventListener("click", cargarUsuarios);
btnBuscar.addEventListener("click", buscarUsuario);
idUsuario.addEventListener("keydown", evento => {
    if (evento.key === "Enter" && !ocupado && cargado) {
        evento.preventDefault();
        buscarUsuario();
    }
});
btnLimpiar.addEventListener("click", limpiarResultados);
btnCancelar.addEventListener("click", limpiarFormulario);
formUsuario.addEventListener("input", limpiarErrorFormulario);

formUsuario.addEventListener("submit", evento => {
    evento.preventDefault();

    if (ocupado || !cargado) {
        return;
    }

    if (usuarioSeleccionado === null) {
        crearUsuario();
    } else {
        actualizarUsuario();
    }
});

async function cargarUsuarios() {
    cambiarCarga(true);
    mostrarEstado("Cargando usuarios...", "");
    let respuesta;

    try {
        respuesta = await fetch(url);

        console.log("GET", url, respuesta.status);

        if (!respuesta.ok) {
            throw new Error("Error HTTP: " + respuesta.status);
        }

        const datos = await respuesta.json();
        console.log("Usuarios recibidos:", datos);

        if (!Array.isArray(datos)) {
            throw new Error("La respuesta no contiene un arreglo de usuarios.");
        }

        usuarios = [];

        datos.forEach(usuario => {
            if (usuario.id >= siguienteIdLocal) {
                siguienteIdLocal = usuario.id + 1;
            }

            if (!idsEliminados.includes(usuario.id)) {
                if (Object.prototype.hasOwnProperty.call(cambios, usuario.id)) {
                    usuarios.push(cambios[usuario.id]);
                } else {
                    usuarios.push(usuario);
                }
            }
        });

        idsLocales.forEach(id => {
            if (Object.prototype.hasOwnProperty.call(cambios, id)) {
                usuarios.push(cambios[id]);
            }
        });

        cargado = true;
        idUsuario.value = "";
        limpiarFormulario();
        mostrarUsuarios(usuarios);
        mostrarEstado("HTTP " + respuesta.status + " - Consulta completada. Se conservaron los cambios de la sesión.", "exito");
    } catch (error) {
        console.error("Error al consultar usuarios:", error);
        mostrarErrorPeticion(respuesta, error, "No fue posible cargar los usuarios.");
    } finally {
        cambiarCarga(false);
    }
}
async function buscarUsuario() {
    const id = Number(idUsuario.value);

    if (!Number.isSafeInteger(id) || id <= 0) {
        mostrarEstado("400 (validación local, sin petición HTTP) - Ingrese un ID entero positivo.", "error");
        return;
    }

    if (idsEliminados.includes(id)) {
        mostrarUsuarios([]);
        mostrarEstado("404 (local, sin petición HTTP) - El usuario fue eliminado durante esta sesión.", "error");
        return;
    }
    if (idsLocales.includes(id)) {
        mostrarUsuarios([cambios[id]]);
        mostrarEstado("200 (local, sin petición HTTP) - Usuario encontrado en esta sesión.", "exito");
        return;
    }

    const destino = `${url}/${id}`;
    cambiarCarga(true);
    mostrarEstado("Buscando usuario...", "");
    let respuesta;

    try {
        respuesta = await fetch(destino);
        console.log("GET", destino, respuesta.status);
        if (!respuesta.ok) {
            throw new Error("Error HTTP: " + respuesta.status);
        }

        const usuario = await respuesta.json();
        if (usuario?.id !== id) {
            throw new Error("La respuesta no contiene el usuario solicitado.");
        }

        mostrarUsuarios([cambios[id] ?? usuario]);
        mostrarEstado("HTTP " + respuesta.status + " - Usuario encontrado.", "exito");
    } catch (error) {
        console.error("Error al buscar usuario:", error);
        if (respuesta?.status === 404) {
            mostrarUsuarios([]);
            mostrarErrorPeticion(respuesta, error, "El usuario no existe.");
        } else {
            mostrarErrorPeticion(respuesta, error, "No fue posible buscar el usuario.");
        }
    } finally {
        cambiarCarga(false);
    }
}
async function crearUsuario() {
    const datos = obtenerDatosFormulario();

    if (datos === null) {
        return;
    }

    cambiarCarga(true);
    mostrarEstado("Creando usuario...", "");

    let respuesta;

    try {
        respuesta = await fetch(url, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(datos)
        });

        console.log("POST", url, respuesta.status);

        if (!respuesta.ok) {
            throw new Error("Error HTTP: " + respuesta.status);
        }

        const usuario = await leerRespuestaEscritura(respuesta);

        console.log("Respuesta POST:", usuario);
        const nuevoUsuario = Object.assign({}, datos, usuario);
        nuevoUsuario.id = siguienteIdLocal;
        siguienteIdLocal++;

        usuarios.push(nuevoUsuario);
        cambios[nuevoUsuario.id] = nuevoUsuario;
        idsLocales.push(nuevoUsuario.id);

        limpiarFormulario();
        idUsuario.value = "";
        mostrarUsuarios(usuarios);
        mostrarResultadoEscritura(respuesta, "POST", "Usuario creado en esta sesión. ID local: " + nuevoUsuario.id + ".");
    } catch (error) {
        console.error("Error al crear usuario:", error);
        mostrarErrorPeticion(respuesta, error, "No fue posible crear el usuario.");
    } finally {
        cambiarCarga(false);
    }
}
function seleccionarUsuario(id) {
    const usuario = usuarios.find(registro => registro.id === id);

    if (!usuario) {
        mostrarEstado("404 (local, sin petición HTTP) - El usuario seleccionado no existe.", "error");
        return;
    }

    limpiarErrorFormulario();
    usuarioSeleccionado = usuario;
    nombre.value = usuario.name;
    nombreUsuario.value = usuario.username;
    email.value = usuario.email;
    telefono.value = usuario.phone;
    ciudad.value = usuario.address.city;
    sitioWeb.value = usuario.website;
    tituloFormulario.textContent = "Actualizar usuario #" + id;
    btnGuardar.textContent = "Guardar cambios";
    btnCancelar.textContent = "Cancelar edición";

    if (idsLocales.includes(id)) {
        detalleFormulario.textContent = "Usuario creado en esta sesión. Se enviará PATCH a JSONPlaceholder y la edición se aplicará en esta página.";
    } else {
        detalleFormulario.textContent = "Modifique los datos y guarde los cambios mediante PATCH.";
    }


    document.querySelector("#panelFormulario").scrollIntoView({ behavior: "smooth" });
    nombre.focus({ preventScroll: true });
}
async function actualizarUsuario() {
    const datos = obtenerDatosFormulario();

    if (datos === null || usuarioSeleccionado === null) {
        return;
    }

    const id = usuarioSeleccionado.id;
    const usuarioAnterior = usuarioSeleccionado;
    datos.address = Object.assign({}, usuarioAnterior.address, datos.address);
    if (datos.phone === usuarioAnterior.phone) {
        delete datos.phone;
    }

    const esLocal = idsLocales.includes(id);

    cambiarCarga(true);
    mostrarEstado("Actualizando usuario...", "");

    let respuesta;

    try {
        respuesta = await fetch(`${url}/${id}`, {
            method: "PATCH",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(datos)
        });

        console.log("PATCH", `${url}/${id}`, respuesta.status);

        if (esLocal) {
            return;
        }

        if (!respuesta.ok) {
            throw new Error("Error HTTP: " + respuesta.status);
        }

        const usuario = await leerRespuestaEscritura(respuesta);

        console.log("Respuesta PATCH:", usuario);
        const usuarioActualizado = Object.assign({}, usuarioAnterior, datos, usuario);
        usuarioActualizado.id = id;
        guardarActualizacion(usuarioActualizado);
        mostrarResultadoEscritura(respuesta, "PATCH", "Usuario actualizado en esta sesión.");
    } catch (error) {
        console.error("Error al actualizar usuario:", error);
        if (!esLocal) {
            mostrarErrorPeticion(respuesta, error, "No fue posible actualizar el usuario.");
        }
    } finally {
        if (esLocal) {
            guardarActualizacion({ ...usuarioAnterior, ...datos });
            mostrarResultadoLocal(respuesta, "PATCH", "Usuario actualizado en esta sesión.");
        }
        cambiarCarga(false);
    }
}

function guardarActualizacion(usuario) {
    usuarios = usuarios.map(registro => {
        if (registro.id === usuario.id) {
            return usuario;
        }

        return registro;
    });

    cambios[usuario.id] = usuario;
    limpiarFormulario();
    idUsuario.value = "";
    mostrarUsuarios(usuarios);
}
async function eliminarUsuario(id) {
    const usuario = usuarios.find(registro => registro.id === id);

    if (!usuario || ocupado) {
        return;
    }

    if (!confirm("¿Desea eliminar a " + usuario.name + "?")) {
        return;
    }

    const esLocal = idsLocales.includes(id);

    cambiarCarga(true);
    mostrarEstado("Eliminando usuario...", "");

    let respuesta;

    try {
        respuesta = await fetch(`${url}/${id}`, {
            method: "DELETE"
        });

        console.log("DELETE", `${url}/${id}`, respuesta.status);

        if (esLocal) {
            return;
        }

        if (!respuesta.ok) {
            throw new Error("Error HTTP: " + respuesta.status);
        }

        idsEliminados.push(id);
        quitarUsuario(id);
        mostrarResultadoEscritura(respuesta, "DELETE", "Usuario eliminado en esta sesión.");
    } catch (error) {
        console.error("Error al eliminar usuario:", error);
        if (!esLocal) {
            mostrarErrorPeticion(respuesta, error, "No fue posible eliminar el usuario.");
        }
    } finally {
        if (esLocal) {
            idsLocales = idsLocales.filter(idLocal => idLocal !== id);
            idsEliminados.push(id);
            quitarUsuario(id);
            mostrarResultadoLocal(respuesta, "DELETE", "Usuario eliminado en esta sesión.");
        }
        cambiarCarga(false);
    }
}

function quitarUsuario(id) {
    usuarios = usuarios.filter(usuario => usuario.id !== id);
    delete cambios[id];

    if (usuarioSeleccionado !== null && usuarioSeleccionado.id === id) {
        limpiarFormulario();
    }

    idUsuario.value = "";
    mostrarUsuarios(usuarios);
}
function obtenerDatosFormulario() {
    const datos = {
        name: nombre.value.trim(),
        username: nombreUsuario.value.trim(),
        email: email.value.trim(),
        phone: telefono.value.trim(),
        address: {
            city: ciudad.value.trim()
        },
        website: sitioWeb.value.trim()
    };

    limpiarErrorFormulario();

    for (const campo of camposValidacion) {
        if (campo.value.trim() === "") {
            mostrarErrorFormulario(campo, "Complete todos los campos del formulario.");
            return null;
        }

        if (campo.maxLength > 0 && campo.value.trim().length > campo.maxLength) {
            mostrarErrorFormulario(campo, "El campo supera la longitud máxima permitida.");
            return null;
        }
    }
    const textoValido = /^[\p{L}\p{M}]+(?:[ .'’\-]+[\p{L}\p{M}]+)*\.?$/u;

    if (!textoValido.test(datos.name)) {
        mostrarErrorFormulario(nombre, "El nombre no debe contener números ni símbolos no permitidos.");
        return null;
    }

    if (!/^[\p{L}0-9_.\-]+$/u.test(datos.username) || !/[\p{L}0-9]/u.test(datos.username)) {
        mostrarErrorFormulario(nombreUsuario, "El usuario solo admite letras, números, puntos, guiones y guiones bajos, sin espacios.");
        return null;
    }

    if (email.validity.typeMismatch || !/^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(datos.email)) {
        mostrarErrorFormulario(email, "Ingrese un correo electrónico válido (por ejemplo, ana@example.com).");
        return null;
    }

    if (datos.phone !== usuarioSeleccionado?.phone && !esTelefonoValido(datos.phone)) {
        mostrarErrorFormulario(telefono, "Ingrese un teléfono con 7 a 15 dígitos y, si corresponde, una extensión de 1 a 8 dígitos.");
        return null;
    }

    if (!textoValido.test(datos.address.city)) {
        mostrarErrorFormulario(ciudad, "La ciudad no debe contener números ni símbolos no permitidos.");
        return null;
    }

    if (obtenerEnlace(datos.website) === null || /\s/.test(datos.website)) {
        mostrarErrorFormulario(sitioWeb, "Ingrese un sitio web válido (por ejemplo, example.com).");
        return null;
    }
    for (const usuario of usuarios) {
        if (usuarioSeleccionado !== null && usuario.id === usuarioSeleccionado.id) {
            continue;
        }

        if (usuario.username.trim().toLowerCase() === datos.username.toLowerCase()) {
            mostrarErrorFormulario(nombreUsuario, "El nombre de usuario ya está registrado.", 409);
            return null;
        }

        if (usuario.email.trim().toLowerCase() === datos.email.toLowerCase()) {
            mostrarErrorFormulario(email, "El correo electrónico ya está registrado.", 409);
            return null;
        }
    }

    return datos;
}
function esTelefonoValido(valor) {
    const formato = /^(\+?(?:[0-9]+|\([0-9]+\))(?:[ .-]?(?:[0-9]+|\([0-9]+\)))*)(?:\s*(?:x|ext\.?)\s*[0-9]{1,8})?$/i;
    const coincidencia = formato.exec(valor);
    if (!coincidencia) {
        return false;
    }

    const digitos = coincidencia[1].replace(/\D/g, "").length;
    return digitos >= 7 && digitos <= 15;
}

function mostrarErrorFormulario(campo, mensaje, codigo = 400) {
    const detalle = codigo + " (validación local, sin petición HTTP) - " + mensaje;
    campo.setAttribute("aria-invalid", "true");
    errorFormulario.textContent = detalle;
    errorFormulario.hidden = false;
    mostrarEstado(detalle, "error");
    console.warn(detalle);
    campo.focus();
}

function limpiarErrorFormulario() {
    if (!errorFormulario.hidden && estado.textContent === errorFormulario.textContent) {
        mostrarEstado("Revise los datos del formulario antes de guardar.", "");
    }

    errorFormulario.hidden = true;
    errorFormulario.textContent = "";

    camposValidacion.forEach(campo => {
        campo.removeAttribute("aria-invalid");
    });
}
function obtenerEnlace(sitio) {
    if (typeof sitio !== "string" || sitio.trim() === "") {
        return null;
    }

    let enlace = sitio.trim();

    if (!enlace.includes("://")) {
        enlace = "https://" + enlace;
    }

    try {
        const direccion = new URL(enlace);

        if ((direccion.protocol === "https:" || direccion.protocol === "http:") && direccion.hostname.includes(".") && !direccion.username && !direccion.password) {
            return direccion.href;
        }
    } catch (error) {
        return null;
    }

    return null;
}
function mostrarUsuarios(datos) {
    contenedor.innerHTML = "";
    totalUsuarios.textContent = `Total de usuarios: ${datos.length}`;

    datos.forEach(usuario => {
        const tarjeta = document.createElement("article");

        tarjeta.innerHTML = `
            <h3 class="nombre"></h3>
            <p class="origen"></p>
            <p><strong>ID:</strong> <span class="id"></span></p>
            <p><strong>Usuario:</strong> <span class="usuario"></span></p>
            <p><strong>Email:</strong> <span class="email"></span></p>
            <p><strong>Teléfono:</strong> <span class="telefono"></span></p>
            <p><strong>Ciudad:</strong> <span class="ciudad"></span></p>
            <p><strong>Sitio web:</strong> <span class="sitio"></span></p>
            <div class="accionesTarjeta">
                <button type="button" class="editar">Editar</button>
                <button type="button" class="eliminar">Eliminar</button>
            </div>
        `;

        tarjeta.querySelector(".nombre").textContent = usuario.name;
        tarjeta.querySelector(".id").textContent = usuario.id;
        tarjeta.querySelector(".usuario").textContent = usuario.username;
        tarjeta.querySelector(".email").textContent = usuario.email;
        tarjeta.querySelector(".telefono").textContent = usuario.phone;
        tarjeta.querySelector(".ciudad").textContent = usuario.address.city;

        const origen = tarjeta.querySelector(".origen");

        if (idsLocales.includes(usuario.id)) {
            origen.textContent = "Creado en esta sesión (local)";
        } else if (Object.prototype.hasOwnProperty.call(cambios, usuario.id)) {
            origen.textContent = "API · Actualizado en esta sesión";
        } else {
            origen.textContent = "Registro de la API";
        }

        const sitio = tarjeta.querySelector(".sitio");
        const direccion = obtenerEnlace(usuario.website);

        if (direccion !== null) {
            const enlace = document.createElement("a");
            enlace.href = direccion;
            enlace.target = "_blank";
            enlace.rel = "noopener noreferrer";
            enlace.textContent = usuario.website;
            sitio.appendChild(enlace);
        } else {
            sitio.textContent = usuario.website;
        }

        const btnEditar = tarjeta.querySelector(".editar");
        const btnEliminar = tarjeta.querySelector(".eliminar");
        btnEditar.disabled = ocupado;
        btnEliminar.disabled = ocupado;

        btnEditar.addEventListener("click", () => {
            seleccionarUsuario(usuario.id);
        });

        btnEliminar.addEventListener("click", () => {
            eliminarUsuario(usuario.id);
        });

        contenedor.appendChild(tarjeta);
    });
}

function limpiarFormulario() {
    limpiarErrorFormulario();
    formUsuario.reset();
    usuarioSeleccionado = null;
    tituloFormulario.textContent = "Crear usuario";
    btnGuardar.textContent = "Crear usuario";
    btnCancelar.textContent = "Limpiar formulario";

    if (cargado) {
        detalleFormulario.textContent = "Ingrese los datos de un nuevo usuario o seleccione Editar en una tarjeta.";
    } else {
        detalleFormulario.textContent = "Cargue los usuarios para comenzar a gestionar los registros.";
    }
}

function limpiarResultados() {
    mostrarUsuarios([]);
    idUsuario.value = "";
    limpiarFormulario();
    mostrarEstado("Resultados ocultos correctamente. Operación local sin petición HTTP.", "exito");
}

async function leerRespuestaEscritura(respuesta) {
    const cuerpo = await respuesta.text();
    if (cuerpo.trim() === "") {
        return {};
    }

    const datos = JSON.parse(cuerpo);
    if (datos === null || typeof datos !== "object" || Array.isArray(datos)) {
        throw new Error("La respuesta no contiene un objeto de usuario.");
    }
    return datos;
}

function mostrarResultadoLocal(respuesta, metodo, mensaje) {
    let resultado;
    let tipo;

    if (respuesta) {
        resultado = "HTTP " + respuesta.status;
    } else {
        resultado = "sin respuesta HTTP";
    }

    if (respuesta && respuesta.ok) {
        tipo = "exito";
    } else {
        tipo = "";
    }

    mostrarEstado(
        metodo + " a JSONPlaceholder: " + resultado + ". " + mensaje,
        tipo
    );
}

function mostrarResultadoEscritura(respuesta, metodo, mensaje) {
    let detalle;

    if (respuesta.status === 202) {
        detalle = "Solicitud " + metodo + " aceptada. ";
    } else {
        detalle = "Solicitud " + metodo + " exitosa. ";
    }

    mostrarEstado(
        "HTTP " + respuesta.status + " - " + detalle + mensaje,
        "exito"
    );
}

function mostrarErrorPeticion(respuesta, error, mensaje) {
    if (respuesta === undefined) {
        mostrarEstado("Sin código HTTP - " + mensaje + " " + error.message, "error");
    } else if (!respuesta.ok) {
        mostrarEstado("HTTP " + respuesta.status + " - " + mensaje, "error");
    } else {
        mostrarEstado("HTTP " + respuesta.status + " recibido - Error al procesar la respuesta. " + mensaje + " " + error.message, "error");
    }
}

function mostrarEstado(mensaje, tipo) {
    estado.textContent = mensaje;
    estado.classList.remove("error", "exito");

    if (tipo !== "") {
        estado.classList.add(tipo);
    }
}

function cambiarCarga(cargando) {
    ocupado = cargando;
    boton.disabled = cargando;
    btnBuscar.disabled = cargando || !cargado;
    btnLimpiar.disabled = cargando || !cargado;
    idUsuario.disabled = cargando || !cargado;
    camposUsuario.disabled = cargando || !cargado;

    contenedor.querySelectorAll("button").forEach(botonTarjeta => {
        botonTarjeta.disabled = cargando;
    });
}
