const express = require('express');
const cors = require('cors');
const swaggerUi = require('swagger-ui-express');
const swaggerSpec = require('./config/swagger');
require('dotenv').config();

const app = express();

// Middlewares
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Documentación Swagger
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
  customCss: '.swagger-ui .topbar { display: none }',
  customSiteTitle: "API Horas Sociales - Documentación"
}));

// Rutas
app.use('/api/proyectos', require('./routes/proyectos.routes'));
app.use('/api/documentos', require('./routes/documentos.routes'));
app.use('/api/observaciones', require('./routes/observaciones.routes')); 

// Ruta principal con enlaces útiles
app.get('/', (req, res) => {
  res.json({ 
    message: 'API de Gestión de Horas Sociales',
    version: '1.0.0',
    documentacion: `${req.protocol}://${req.get('host')}/api-docs`,
    endpoints: {
      proyectos: '/api/proyectos',
      documentos: '/api/documentos',
      estadisticas: '/api/proyectos/stats'
    }
  });
});

// Ruta para el JSON de Swagger (opcional)
app.get('/swagger.json', (req, res) => {
  res.setHeader('Content-Type', 'application/json');
  res.send(swaggerSpec);
});

// Manejo de errores
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    success: false,
    message: 'Error interno del servidor',
    error: err.message
  });
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`🚀 Servidor corriendo en puerto ${PORT}`);
  console.log(`📍 API: http://localhost:${PORT}`);
  console.log(`📚 Documentación Swagger: http://localhost:${PORT}/api-docs`);
});