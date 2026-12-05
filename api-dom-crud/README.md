# Directorio CRUD con JSONPlaceholder

Aplicación web desarrollada con HTML, CSS y JavaScript
que consume una API REST pública e implementa las
cuatro operaciones fundamentales del CRUD.

## Funcionalidades

- Consultar usuarios mediante GET.
- Crear usuarios mediante POST.
- Actualizar usuarios mediante PATCH.
- Eliminar usuarios mediante DELETE.
- Buscar usuarios por ID.
- Validar los campos del formulario.
- Evitar nombres de usuario y correos duplicados.
- Mostrar mensajes de éxito y error.
- Actualizar dinámicamente el DOM.
- Diseño responsive.

## Ejecución local

Abrir el archivo index.html en el navegador.
Se requiere conexión a Internet para consumir la API.

## Ejecución mediante Docker

Construir la imagen:

```bash
docker build -t api-dom-crud .
```

Ejecutar el contenedor:

```bash
docker run -d -p 8080:80 --name directorio-crud api-dom-crud
```

Acceder desde el navegador a:

http://localhost:8080

Para detener el contenedor:

```bash
docker stop directorio-crud
```

Docker Hub

```bash
docker run -d -p 8080:80 --name directorio-crud arelysotavalo/api-dom.crud:latest
```

## Verificación de las peticiones HTTP

Abrir las herramientas de desarrollo del navegador
mediante F12 y seleccionar Network > Fetch/XHR.

- Cargar usuarios: GET /users.
- Buscar un usuario: GET /users/{id}.
- Crear un usuario: POST /users.
- Actualizar un usuario: PATCH /users/{id}.
- Eliminar un usuario: DELETE /users/{id}.

Las pestañas Network y Console permiten verificar
las solicitudes, respuestas y códigos de estado HTTP.

## Consideraciones

JSONPlaceholder es una API REST pública de pruebas
que simula las operaciones de escritura sin almacenar
permanentemente los cambios en el servidor.

La aplicación conserva los cambios en memoria durante
la sesión del navegador. Los usuarios creados reciben
identificadores locales únicos.

Al actualizar o eliminar usuarios locales, se envían
las peticiones HTTP correspondientes y se informa
el resultado real de la solicitud. Los cambios locales
se aplican incluso si la petición falla.

Al recargar la página se restablecen los datos originales.

## API utilizada

https://jsonplaceholder.typicode.com/users
