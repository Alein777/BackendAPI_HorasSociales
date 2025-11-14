const express = require('express');
const router = express.Router();
const DocumentosController = require('../controllers/documentos.controller');
const upload = require('../middlewares/upload');

router.post('/', upload.single('file'), DocumentosController.upload);
router.get('/:id/download', DocumentosController.download);
router.delete('/:id', DocumentosController.delete);

module.exports = router;
