# Subida de archivos con Express y express-fileupload

En este ejemplo se muestra cómo subir archivos (imágenes) a un servidor Node.js con **Express** usando el middleware **express-fileupload**, y cómo consumir esa subida desde un cliente HTML/JavaScript sencillo.

## Idea general

El flujo es este:

1. El cliente selecciona un archivo y lo envía al servidor con `fetch` y un `FormData`.
2. El servidor recibe el archivo gracias a `express-fileupload`, lo valida y lo guarda en una carpeta local (`uploads/imgs`).
3. El servidor responde con el nombre del archivo guardado.
4. El cliente muestra el mensaje de respuesta y puede visualizar la imagen servida desde `/uploads/imgs`.

---

## Parte servidor

### 1. Instalación y configuración del middleware

Se instala `express-fileupload` y se configura en la clase `Server` (`app/server.js`):

```js
import fileUpload from 'express-fileupload';

this.app.use(fileUpload({
    useTempFiles: true,
    tempFileDir: '/tmp/',
    createParentPath: true
}));
```

- `useTempFiles: true`: el archivo subido se guarda temporalmente en disco (en lugar de mantenerlo en memoria).
- `tempFileDir: '/tmp/'`: carpeta temporal donde se almacena mientras se procesa.
- `createParentPath: true`: si la carpeta de destino no existe, la crea automáticamente.

Además, se sirven archivos estáticos para poder acceder desde el navegador a la página cliente y a las imágenes subidas:

```js
this.app.use(express.static('public'));          // Cliente: http://localhost:9090/
this.app.use('/uploads', express.static('uploads')); // Imágenes: http://localhost:9090/uploads/imgs/...
```

### 2. Ruta de subida

En `routes/uploads-routes.js` se define la ruta y se aplica un middleware de validación antes del controlador:

```js
import { Router } from 'express';
import { validarArchivoSubir } from '../middlewares/validar-archivo-middleware.js';
import { cargarArchivo, eliminarArchivo } from '../controllers/uploads-controller.js';

export const router = Router();

router.post('/', validarArchivoSubir, cargarArchivo);
router.delete('/:id', eliminarArchivo);
```

Esta ruta se monta en `app/server.js` con el prefijo `/api/uploads`:

```js
this.uploadsPath = '/api/uploads';
this.app.use(this.uploadsPath, uploadsRoutes);
```

Por tanto, la subida se hace con un `POST` a `/api/uploads`.

### 3. Validación del archivo recibido

En `middlewares/validar-archivo-middleware.js` se comprueba que llega un archivo con el nombre de campo `archivo`:

```js
export const validarArchivoSubir = (req, res = response, next) => {
    if (!req.files || Object.keys(req.files).length === 0 || !req.files.archivo) {
        return res.status(400).json({
            msg: 'No hay archivos que subir - validarArchivoSubir'
        });
    }
    next();
}
```

Es importante que el nombre del campo (`archivo`) coincida con el nombre que se usa en el cliente al hacer el `append` del `FormData`.

### 4. Controlador

En `controllers/uploads-controller.js` se llama a la función auxiliar que mueve el archivo a su destino:

```js
const cargarArchivo = async (req, res = response) => {
    try {
        const nombre = await subirArchivo(req.files, undefined, 'imgs');
        res.json({ nombre });
    } catch (err) {
        console.error('Error en cargarArchivo:', err);
        const msg = (err && err.message) ? err.message : String(err);
        res.status(400).json({ msg });
    }
}
```

- `req.files` contiene los archivos subidos (los pone `express-fileupload`).
- `undefined` hace que se usen las extensiones permitidas por defecto (`png`, `jpg`, `jpeg`, `gif`).
- `'imgs'` es la carpeta de destino dentro de `uploads/`.
- Si todo va bien, se devuelve el nombre generado para el archivo.

### 5. Helper que guarda el archivo

En `helpers/funciones-auxiliares.js` está la lógica de guardado:

```js
export const subirArchivo = (files, extensionesValidas = ['png','jpg','jpeg','gif'], carpeta = '') => {
    return new Promise((resolve, reject) => {
        const __dirname = dirname(fileURLToPath(import.meta.url));
        const { archivo } = files;
        const nombreCortado = archivo.name.split('.');
        const extension = nombreCortado[nombreCortado.length - 1];

        // Validar la extension
        if (!extensionesValidas.includes(extension)) {
            return reject(`La extensión ${ extension } no es permitida - ${extensionesValidas}`);
        }

        const nombreTemp = uuidv4() + '.' + extension;
        const uploadPath = path.join(__dirname, '../uploads/', carpeta, nombreTemp);

        archivo.mv(uploadPath, (err) => {
            if (err) {
                reject(err);
            }
            resolve(nombreTemp);
        });
    });
}
```

Puntos clave:

- Se extrae `archivo` de `req.files`.
- Se comprueba la extensión contra una lista permitida.
- Se genera un nombre único con `uuidv4()` para evitar colisiones.
- Se usa `archivo.mv(uploadPath, ...)` (método que aporta `express-fileupload`) para mover el archivo temporal a la carpeta definitiva.
- Se devuelve el nombre final del archivo.

---

## Parte cliente

El cliente está en `public/index.html` y se sirve desde el propio Express (`http://localhost:9090`).

### 1. Selección del archivo

Se usa un `input type="file"` oculto y un botón "Examinar..." que dispara el selector del sistema:

```html
<input type="file" id="fileInput" accept="image/png,image/jpeg,image/jpg,image/gif">
<button type="button" id="btnExaminar">Examinar...</button>
```

```js
const fileInput = document.getElementById('fileInput');
const btnExaminar = document.getElementById('btnExaminar');

btnExaminar.addEventListener('click', function () {
    fileInput.click();
});
```

Al cambiar el input, se guarda la referencia al archivo seleccionado y se muestra una vista previa con `URL.createObjectURL(file)`.

### 2. Envío con FormData y fetch

Para enviar el archivo se construye un `FormData` y se envía por `POST`:

```js
const formdata = new FormData();
formdata.append('archivo', file, file.name);

const requestOptions = {
    method: 'POST',
    body: formdata,
    redirect: 'follow'
};

fetch('http://127.0.0.1:9090/api/uploads', requestOptions)
    .then((response) => response.text())
    .then((result) => {
        console.log(result);
        const data = JSON.parse(result);
        // ... mostrar mensaje y actualizar la galería
    })
    .catch((error) => console.error(error));
```

Detalles importantes:

- El nombre `'archivo'` en `formdata.append('archivo', ...)` debe coincidir con el que espera el servidor (`req.files.archivo`).
- No hay que fijar manualmente la cabecera `Content-Type`. Cuando se envía un `FormData`, el navegador añade automáticamente `multipart/form-data` con el `boundary` correcto. Si se pone a mano, el `boundary` puede no coincidir y el servidor no parsea bien el archivo.
- La respuesta del servidor es JSON (`{ "nombre": "..." }` o `{ "msg": "..." }` en caso de error), así que la leo como texto y la parseo.

### 3. Mostrar el resultado

Si la subida va bien, se muestra el mensaje devuelto por el servidor y se añade la imagen a la galería usando la ruta estática donde se ha guardado:

```js
mostrarEstado('Archivo subido correctamente: ' + data.nombre, 'ok');

const src = '/uploads/imgs/' + encodeURIComponent(data.nombre);
```

Como en `server.js` se ha expuesto `uploads` como estático, la imagen queda accesible directamente en `/uploads/imgs/<nombre>`.

---

## Prueba rápida

1. Instalar dependencias: `npm install`
2. Arrancar el servidor: `node app/app.js` (o con nodemon)
3. Abrir en el navegador: `http://localhost:9090`
4. Pulsar **Examinar...**, elegir una imagen y pulsar **Subir archivo**

El archivo se guardará en `uploads/imgs/` con un nombre único (UUID + extensión).
