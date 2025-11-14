const express = require('express');
const router = express.Router();
const ObservacionesController = require('../controllers/observaciones.controller');

/**
 * @swagger
 * /api/observaciones/{proyectoId}:
 *   get:
 *     summary: Obtener observaciones de un proyecto
 *     tags: [Observaciones]
 *     parameters:
 *       - in: path
 *         name: proyectoId
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Lista de observaciones
 */
router.get('/:proyectoId', ObservacionesController.getByProyecto);

/**
 * @swagger
 * /api/observaciones:
 *   post:
 *     summary: Crear nueva observación
 *     tags: [Observaciones]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               proyecto_id:
 *                 type: integer
 *               observacion:
 *                 type: string
 *     responses:
 *       201:
 *         description: Observación creada
 */
router.post('/', ObservacionesController.create);

module.exports = router;