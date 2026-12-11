import path from 'path';
import { v4 as uuidv4 } from 'uuid';  //Este paquete nos permitirá crear un archivo con nombre único.
import { dirname } from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

export const subirArchivo = ( files, extensionesValidas = ['png','jpg','jpeg','gif'], carpeta = '' ) => {

    return new Promise( (resolve, reject) => {

        const __dirname = dirname(fileURLToPath(import.meta.url));

        const { archivo } = files;
        const nombreCortado = archivo.name.split('.');
        const extension = nombreCortado[ nombreCortado.length - 1 ];

        //Validar la extension
        if ( !extensionesValidas.includes( extension ) ) {
            return reject(`La extensión ${ extension } no es permitida - ${extensionesValidas}`);
        }
        
        const nombreTemp = uuidv4() + '.' + extension;
        // console.log('nombreTemp: ',nombreTemp);
        // console.log('carpeta: ', carpeta);
        // console.log('nombreTemp: ', nombreTemp);
        // console.log('__dirname: ', __dirname);
        const uploadPath = path.join( __dirname, '../uploads/', carpeta, nombreTemp );
        console.log('uploadPath: ',uploadPath);
        archivo.mv(uploadPath, (err) => {
            if (err) {
                reject(err);
            }
            resolve( nombreTemp );
        });

    });
}


export const borrarArchivo = (idArchivo, carpeta = 'imgs', extension = 'jpg') => {
    return new Promise((resolve, reject) => {
        const __dirname = dirname(fileURLToPath(import.meta.url));
        const filePath = path.join(__dirname, '../uploads', carpeta, `${idArchivo}.${extension}`);

        if (fs.existsSync(filePath)) {
            console.log('filePath: ',filePath);
            fs.unlink(filePath, (err) => {
                if (err) {
                    return reject(`Error al intentar borrar el archivo: ${err.message}`);
                }
                resolve('Archivo borrado con éxito');
            });
        } else {
            reject('Archivo no encontrado');
        }
    });
};

