const swaggerJsdoc = require('swagger-jsdoc');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'API de Gestión de Horas Sociales',
      version: '1.0.0',
      description: 'API REST para el sistema de gestión de proyectos de horas sociales de la Universidad',
      contact: {
        name: 'Soporte Técnico',
        email: 'soporte@universidad.edu.sv'
      },
      license: {
        name: 'MIT',
        url: 'https://opensource.org/licenses/MIT'
      }
    },
    servers: [
      {
        url: 'http://localhost:3000',
        description: 'Servidor de desarrollo'
      }
    ],
    tags: [
      {
        name: 'Proyectos',
        description: 'Operaciones relacionadas con proyectos de horas sociales'
      },
      {
        name: 'Documentos',
        description: 'Gestión de documentos adjuntos a proyectos'
      },
      {
        name: 'Estadísticas',
        description: 'Estadísticas y reportes del sistema'
      }
    ],
    components: {
      schemas: {
        Proyecto: {
          type: 'object',
          required: ['nombre_proyecto', 'institucion', 'ciclo', 'departamento', 'estudiantes'],
          properties: {
            id: {
              type: 'integer',
              description: 'ID único del proyecto'
            },
            nombre_proyecto: {
              type: 'string',
              description: 'Nombre completo del proyecto'
            },
            institucion: {
              type: 'string',
              description: 'Institución donde se realizó el proyecto'
            },
            direccion: {
              type: 'string',
              description: 'Dirección de la institución'
            },
            telefono: {
              type: 'string',
              description: 'Teléfono de contacto'
            },
            departamento: {
              type: 'string',
              description: 'Departamento geográfico'
            },
            ciclo: {
              type: 'string',
              description: 'Ciclo académico (ej: I-2025)'
            },
            fecha_registro: {
              type: 'string',
              format: 'date',
              description: 'Fecha de registro del proyecto'
            },
            observaciones: {
              type: 'string',
              description: 'Observaciones adicionales'
            },
            estudiantes: {
              type: 'array',
              items: {
                $ref: '#/components/schemas/Estudiante'
              }
            }
          }
        },
        Estudiante: {
          type: 'object',
          required: ['carnet', 'nombre_completo'],
          properties: {
            carnet: {
              type: 'string',
              description: 'Carnet del estudiante'
            },
            nombre_completo: {
              type: 'string',
              description: 'Nombre completo del estudiante'
            }
          }
        },
        Error: {
          type: 'object',
          properties: {
            success: {
              type: 'boolean',
              example: false
            },
            message: {
              type: 'string'
            },
            error: {
              type: 'string'
            }
          }
        }
      }
    }
  },
  apis: ['./routes/*.js', './controllers/*.js'] // Archivos donde buscar anotaciones
};

const swaggerSpec = swaggerJsdoc(options);

module.exports = swaggerSpec;