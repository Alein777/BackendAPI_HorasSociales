const db = require('../config/database');
const fs = require('fs');
const path = require('path');

class DocumentosController {

  // Subir documento
  static async upload(req, res) {
    try {
      const { proyecto_id } = req.body;
      const file = req.file;

      if (!file) {
        return res.status(400).json({
          success: false,
          message: 'No se proporcionó ningún archivo'
        });
      }

      const [result] = await db.query(
        `INSERT INTO documentos (proyecto_id, nombre_archivo, ruta_archivo, tipo_archivo, tamanio)
         VALUES (?, ?, ?, ?, ?)`,
        [
          proyecto_id,
          file.originalname,
          file.path,
          file.mimetype,
          file.size
        ]
      );

      res.status(201).json({
        success: true,
        message: 'Documento subido exitosamente',
        data: {
          id: result.insertId,
          nombre: file.originalname
        }
      });

    } catch (error) {
      console.error('Error en upload:', error);
      res.status(500).json({
        success: false,
        message: 'Error al subir documento',
        error: error.message
      });
    }
  }

  // Descargar documento
  static async download(req, res) {
    try {
      const { id } = req.params;

      const [documentos] = await db.query(
        'SELECT * FROM documentos WHERE id = ?',
        [id]
      );

      if (documentos.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Documento no encontrado'
        });
      }

      const documento = documentos[0];

      if (!fs.existsSync(documento.ruta_archivo)) {
        return res.status(404).json({
          success: false,
          message: 'Archivo no encontrado en el servidor'
        });
      }

      res.download(documento.ruta_archivo, documento.nombre_archivo);

    } catch (error) {
      console.error('Error en download:', error);
      res.status(500).json({
        success: false,
        message: 'Error al descargar documento',
        error: error.message
      });
    }
  }

  // Eliminar documento
  static async delete(req, res) {
    try {
      const { id } = req.params;

      const [documentos] = await db.query(
        'SELECT * FROM documentos WHERE id = ?',
        [id]
      );

      if (documentos.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Documento no encontrado'
        });
      }

      const documento = documentos[0];

      // Eliminar archivo físico
      if (fs.existsSync(documento.ruta_archivo)) {
        fs.unlinkSync(documento.ruta_archivo);
      }

      // Eliminar registro de BD
      await db.query('DELETE FROM documentos WHERE id = ?', [id]);

      res.json({
        success: true,
        message: 'Documento eliminado exitosamente'
      });

    } catch (error) {
      console.error('Error en delete:', error);
      res.status(500).json({
        success: false,
        message: 'Error al eliminar documento',
        error: error.message
      });
    }
  }
}

module.exports = DocumentosController;
