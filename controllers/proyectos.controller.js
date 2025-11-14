const db = require('../config/database');

class ProyectosController {

  // Obtener todos los proyectos con filtros
  static async getAll(req, res) {
    try {
      const { ciclo, departamento, search, estado } = req.query;

      let query = `
        SELECT 
          p.*,
          COUNT(DISTINCT pe.estudiante_id) as total_estudiantes,
          COUNT(DISTINCT d.id) as total_documentos,
          GROUP_CONCAT(DISTINCT e.carnet) as carnets_estudiantes
        FROM proyectos p
        LEFT JOIN proyecto_estudiantes pe ON p.id = pe.proyecto_id
        LEFT JOIN estudiantes e ON pe.estudiante_id = e.id
        LEFT JOIN documentos d ON p.id = d.proyecto_id
        WHERE 1=1
      `;

      const params = [];

      if (ciclo) {
        query += ' AND p.ciclo = ?';
        params.push(ciclo);
      }

      if (departamento) {
        query += ' AND p.departamento = ?';
        params.push(departamento);
      }

      if (estado) {
        query += ' AND p.estado = ?';
        params.push(estado);
      }

      if (search) {
        query += ` AND (
          p.nombre_proyecto LIKE ? OR 
          p.institucion LIKE ? OR
          e.nombre_completo LIKE ?
        )`;
        const searchParam = `%${search}%`;
        params.push(searchParam, searchParam, searchParam);
      }

      query += ' GROUP BY p.id ORDER BY p.created_at DESC';

      const [proyectos] = await db.query(query, params);

      res.json({
        success: true,
        data: proyectos,
        total: proyectos.length
      });
    } catch (error) {
      console.error('Error en getAll:', error);
      res.status(500).json({
        success: false,
        message: 'Error al obtener proyectos',
        error: error.message
      });
    }
  }

  // Obtener un proyecto por ID con todos sus detalles
  static async getById(req, res) {
    try {
      const { id } = req.params;

      // Obtener información del proyecto
      const [proyectos] = await db.query(
        'SELECT * FROM proyectos WHERE id = ?',
        [id]
      );

      if (proyectos.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Proyecto no encontrado'
        });
      }

      const proyecto = proyectos[0];

      // Obtener estudiantes del proyecto
      const [estudiantes] = await db.query(`
        SELECT e.* 
        FROM estudiantes e
        INNER JOIN proyecto_estudiantes pe ON e.id = pe.estudiante_id
        WHERE pe.proyecto_id = ?
      `, [id]);

      // Obtener documentos del proyecto
      const [documentos] = await db.query(
        'SELECT * FROM documentos WHERE proyecto_id = ?',
        [id]
      );

      res.json({
        success: true,
        data: {
          ...proyecto,
          estudiantes,
          documentos
        }
      });
    } catch (error) {
      console.error('Error en getById:', error);
      res.status(500).json({
        success: false,
        message: 'Error al obtener proyecto',
        error: error.message
      });
    }
  }

  // Crear un nuevo proyecto
  static async create(req, res) {
    const connection = await db.getConnection();

    try {
      await connection.beginTransaction();

      const {
        nombre_proyecto,
        institucion,
        tipo_entidad,
        direccion,
        telefono,
        departamento,
        municipio,
        ciclo,
        fecha_registro,
        encargado,
        estudiantes
      } = req.body;

      console.log(' Creando proyecto:', {
        nombre_proyecto,
        institucion,
        ciclo,
        total_estudiantes: estudiantes?.length
      });

      // Validaciones básicas
      if (!nombre_proyecto || !institucion || !ciclo || !departamento) {
        await connection.rollback();
        return res.status(400).json({
          success: false,
          message: 'Faltan campos requeridos: nombre_proyecto, institucion, ciclo, departamento'
        });
      }

      if (!estudiantes || estudiantes.length === 0) {
        await connection.rollback();
        return res.status(400).json({
          success: false,
          message: 'Debe incluir al menos un estudiante'
        });
      }

      // Insertar proyecto
      console.log(' Insertando proyecto...');
      const [resultProyecto] = await connection.query(
        `INSERT INTO proyectos 
        (nombre_proyecto, institucion, tipo_entidad, direccion, telefono, departamento, municipio, ciclo, fecha_registro, encargado, estado)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          nombre_proyecto,
          institucion,
          tipo_entidad || null,
          direccion || null,
          telefono || null,
          departamento,
          municipio || null,
          ciclo,
          fecha_registro || null,
          encargado || null,
          'En proceso'
        ]
      );

      const proyectoId = resultProyecto.insertId;
      console.log(' Proyecto insertado con ID:', proyectoId);

      // Insertar o vincular estudiantes
      for (const est of estudiantes) {
        if (!est.carnet) {
          console.log(' Estudiante sin carnet, saltando...');
          continue;
        }

        console.log(' Procesando estudiante:', est.carnet);

        // Verificar si el estudiante ya existe
        const [estudianteExistente] = await connection.query(
          'SELECT id FROM estudiantes WHERE carnet = ?',
          [est.carnet]
        );

        let estudianteId;

        if (estudianteExistente.length > 0) {
          estudianteId = estudianteExistente[0].id;
          console.log('✓ Estudiante existente, ID:', estudianteId);

          // Actualizar datos del estudiante si se proporcionan
          await connection.query(
            'UPDATE estudiantes SET nombre_completo = ?, genero = ?, carrera = ? WHERE id = ?',
            [est.nombre_completo || '', est.genero || null, est.carrera || null, estudianteId]
          );
        } else {
          // Insertar nuevo estudiante
          const [resultEstudiante] = await connection.query(
            'INSERT INTO estudiantes (carnet, codigo_estudiante, nombre_completo, genero, carrera) VALUES (?, ?, ?, ?, ?)',
            [est.carnet, est.carnet, est.nombre_completo || '', est.genero || null, est.carrera || null]
          );
          estudianteId = resultEstudiante.insertId;
          console.log('✓ Nuevo estudiante creado, ID:', estudianteId);
        }

        // Vincular estudiante con proyecto
        await connection.query(
          'INSERT INTO proyecto_estudiantes (proyecto_id, estudiante_id) VALUES (?, ?)',
          [proyectoId, estudianteId]
        );
        console.log('✓ Estudiante vinculado al proyecto');
      }

      await connection.commit();
      console.log(' Transacción completada exitosamente');

      res.status(201).json({
        success: true,
        message: 'Proyecto creado exitosamente',
        data: { id: proyectoId }
      });

    } catch (error) {
      await connection.rollback();
      console.error(' Error en create:', error);
      console.error('Stack:', error.stack);
      res.status(500).json({
        success: false,
        message: 'Error al crear proyecto',
        error: error.message,
        sqlMessage: error.sqlMessage,
        code: error.code
      });
    } finally {
      connection.release();
    }
  }

  // Actualizar proyecto
  static async update(req, res) {
    const connection = await db.getConnection();

    try {
      await connection.beginTransaction();

      const { id } = req.params;
      const {
        nombre_proyecto,
        institucion,
        tipo_entidad,
        direccion,
        telefono,
        departamento,
        municipio,
        ciclo,
        fecha_registro,
        encargado,
        estudiantes
      } = req.body;

      // Verificar que el proyecto existe
      const [proyectoExiste] = await connection.query(
        'SELECT id FROM proyectos WHERE id = ?',
        [id]
      );

      if (proyectoExiste.length === 0) {
        await connection.rollback();
        return res.status(404).json({
          success: false,
          message: 'Proyecto no encontrado'
        });
      }

      // Actualizar proyecto
      await connection.query(
        `UPDATE proyectos SET 
        nombre_proyecto = ?, institucion = ?, tipo_entidad = ?, direccion = ?, telefono = ?,
        departamento = ?, municipio = ?, ciclo = ?, fecha_registro = ?, encargado = ?,
        updated_at = CURRENT_TIMESTAMP
        WHERE id = ?`,
        [nombre_proyecto, institucion, tipo_entidad, direccion, telefono, departamento, municipio, ciclo, fecha_registro, encargado, id]
      );

      // Si se proporcionan estudiantes, actualizar la relación
      if (estudiantes && estudiantes.length > 0) {
        // Eliminar relaciones anteriores
        await connection.query(
          'DELETE FROM proyecto_estudiantes WHERE proyecto_id = ?',
          [id]
        );

        // Insertar nuevas relaciones
        for (const est of estudiantes) {
          // Validar que tenga al menos el carnet
          if (!est.carnet) {
            continue;
          }

          // Buscar si el estudiante ya existe por carnet
          const [estudianteExistente] = await connection.query(
            'SELECT id FROM estudiantes WHERE carnet = ?',
            [est.carnet]
          );

          let estudianteId;

          if (estudianteExistente.length > 0) {
            estudianteId = estudianteExistente[0].id;

            // Actualizar datos del estudiante
            if (est.nombre_completo || est.genero || est.carrera) {
              await connection.query(
                'UPDATE estudiantes SET nombre_completo = ?, genero = ?, carrera = ? WHERE id = ?',
                [est.nombre_completo || '', est.genero || null, est.carrera || null, estudianteId]
              );
            }
          } else {
            // Insertar nuevo estudiante
            const [resultEstudiante] = await connection.query(
              'INSERT INTO estudiantes (carnet, codigo_estudiante, nombre_completo, genero, carrera) VALUES (?, ?, ?, ?, ?)',
              [est.carnet, est.carnet, est.nombre_completo || '', est.genero || null, est.carrera || null]
            );
            estudianteId = resultEstudiante.insertId;
          }

          // Vincular estudiante con proyecto
          await connection.query(
            'INSERT IGNORE INTO proyecto_estudiantes (proyecto_id, estudiante_id) VALUES (?, ?)',
            [id, estudianteId]
          );
        }
      }

      await connection.commit();

      res.json({
        success: true,
        message: 'Proyecto actualizado exitosamente'
      });

    } catch (error) {
      await connection.rollback();
      console.error('Error en update:', error);
      res.status(500).json({
        success: false,
        message: 'Error al actualizar proyecto',
        error: error.message,
        details: error.sqlMessage || error.toString()
      });
    } finally {
      connection.release();
    }
  }

  // Eliminar proyecto
  static async delete(req, res) {
    try {
      const { id } = req.params;

      // Eliminar documentos físicos asociados
      const [documentos] = await db.query(
        'SELECT ruta_archivo FROM documentos WHERE proyecto_id = ?',
        [id]
      );

      const fs = require('fs');
      documentos.forEach(doc => {
        if (fs.existsSync(doc.ruta_archivo)) {
          fs.unlinkSync(doc.ruta_archivo);
        }
      });

      // Eliminar proyecto (CASCADE eliminará relaciones, documentos y observaciones en BD)
      await db.query('DELETE FROM proyectos WHERE id = ?', [id]);

      res.json({
        success: true,
        message: 'Proyecto eliminado exitosamente'
      });

    } catch (error) {
      console.error('Error en delete:', error);
      res.status(500).json({
        success: false,
        message: 'Error al eliminar proyecto',
        error: error.message
      });
    }
  }

  // Obtener estadísticas
static async getStats(req, res) {
  try {
    // Proyectos finalizados
    const [finalizados] = await db.query(
      "SELECT COUNT(*) as total FROM proyectos WHERE estado = 'Finalizado'"
    );
    
    // Proyectos en curso
    const [enCurso] = await db.query(
      "SELECT COUNT(*) as total FROM proyectos WHERE estado = 'En proceso'"
    );
    
    // Estudiantes activos (estudiantes en proyectos en curso)
    const [estudiantesActivos] = await db.query(`
      SELECT COUNT(DISTINCT pe.estudiante_id) as total
      FROM proyecto_estudiantes pe
      INNER JOIN proyectos p ON pe.proyecto_id = p.id
      WHERE p.estado = 'En proceso'
    `);
    
    // Total de departamentos distintos
    const [departamentos] = await db.query(
      'SELECT COUNT(DISTINCT departamento) as total FROM proyectos'
    );
    
    res.json({
      success: true,
      data: {
        proyectos_finalizados: finalizados[0].total,
        proyectos_en_curso: enCurso[0].total,
        estudiantes_activos: estudiantesActivos[0].total,
        total_departamentos: departamentos[0].total
      }
    });
  } catch (error) {
    console.error('Error en getStats:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener estadísticas',
      error: error.message
    });
  }
}

  // Actualizar estado del proyecto
  static async updateEstado(req, res) {
    const connection = await db.getConnection();

    try {
      await connection.beginTransaction();

      const { id } = req.params;
      const { estado, observacion } = req.body;

      // Validar estado
      const estadosValidos = ['En proceso', 'Finalizado', 'Rechazado'];
      if (!estadosValidos.includes(estado)) {
        await connection.rollback();
        return res.status(400).json({
          success: false,
          message: 'Estado inválido. Use: En proceso, Finalizado o Rechazado'
        });
      }

      // Actualizar estado del proyecto
      await connection.query(
        'UPDATE proyectos SET estado = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
        [estado, id]
      );

      // Si hay observación, agregarla a la bitácora
      if (observacion) {
        await connection.query(
          'INSERT INTO observaciones (proyecto_id, observacion, usuario) VALUES (?, ?, ?)',
          [id, observacion, 'Administrador']
        );
      }

      await connection.commit();

      res.json({
        success: true,
        message: 'Estado actualizado exitosamente'
      });

    } catch (error) {
      await connection.rollback();
      console.error('Error en updateEstado:', error);
      res.status(500).json({
        success: false,
        message: 'Error al actualizar estado',
        error: error.message
      });
    } finally {
      connection.release();
    }
  }
}

module.exports = ProyectosController;