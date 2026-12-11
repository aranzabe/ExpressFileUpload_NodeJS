import { Router } from 'express';

import { validarArchivoSubir } from '../middlewares/validar-archivo-middleware.js';
import { cargarArchivo, eliminarArchivo  } from'../controllers/uploads-controller.js';
//const { coleccionesPermitidas } = require('../helpers');


export const router = Router();


router.post( '/', validarArchivoSubir, cargarArchivo );
router.delete('/:id', eliminarArchivo); 