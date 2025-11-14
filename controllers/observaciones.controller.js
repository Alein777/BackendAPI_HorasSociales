const db = require('../config/database');

class ObservacionesController {
  
  // Obtener observaciones de un proyecto
  static async getByProyecto(req, res) {
    try {
      const { proyectoId } = req.params;
      
      const [observaciones] = await db.query(
        `SELECT * FROM observaciones 
         WHERE proyecto_id = ? 
         ORDER BY created_at DESC`,
        [proyectoId]
      );
      
      res.json({
        success: true,
        data: observaciones
      });
      
    } catch (error) {
      console.error('Error en getByProyecto:', error);
      res.status(500).json({
        success: false,
        message: 'Error al obtener observaciones',
        error: error.message
      });
    }
  }

  // Crear nueva observación
  static async create(req, res) {
    try {
      const { proyecto_id, observacion, usuario } = req.body;
      
      if (!proyecto_id || !observacion) {
        return res.status(400).json({
          success: false,
          message: 'proyecto_id y observacion son requeridos'
        });
      }
      
      const [result] = await db.query(
        `INSERT INTO observaciones (proyecto_id, observacion, usuario)
         VALUES (?, ?, ?)`,
        [proyecto_id, observacion, usuario || 'Administrador']
      );
      
      // Obtener la observación creada
      const [nuevaObservacion] = await db.query(
        'SELECT * FROM observaciones WHERE id = ?',
        [result.insertId]
      );
      
      res.status(201).json({
        success: true,
        message: 'Observación creada exitosamente',
        data: nuevaObservacion[0]
      });
      
    } catch (error) {
      console.error('Error en create:', error);
      res.status(500).json({
        success: false,
        message: 'Error al crear observación',
        error: error.message
      });
    }
  }
}

module.exports = ObservacionesController;