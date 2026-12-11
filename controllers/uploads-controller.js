import  { response } from 'express';
import { subirArchivo, borrarArchivo } from '../helpers/funciones-auxiliares.js';




const cargarArchivo = async(req, res = response) => {

    try {
        //Comentando/descomentando lo siguiente se admiten textos/imágenes. Los nombres de las carpetas, en lugar de literalmente, deberían estar definidos en .env.
        //const nombre = await subirArchivo( req.files, ['txt','md'], 'textos' );  //<-- Podemos filtrar los archivos permitidos por extensión.
        const nombre = await subirArchivo( req.files, undefined, 'imgs' );  //<-- Por defecto coge archivos de imagen (ver declaración de subirArchuvo en helpers).
        res.json({ nombre });
    } catch (err) {
        console.error('Error en cargarArchivo:', err);
        const msg = (err && err.message) ? err.message : String(err);
        res.status(400).json({ msg });
    }
}




const eliminarArchivo = async(req, res = response ) => {
    const idArchivo = req.params.id;

    try {
        const mensaje = await borrarArchivo(idArchivo);
        res.status(200).json({ msg: mensaje });
    } catch (error) {
        res.status(404).json({ msg: error });
    }
}



export {
    cargarArchivo,
    eliminarArchivo
}

