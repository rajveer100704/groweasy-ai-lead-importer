import { Router } from 'express';
import { handleImport } from '../controllers/import.controller';
import { uploadMiddleware } from '../middleware/upload.middleware';

const router = Router();

router.post('/import', uploadMiddleware.single('file'), handleImport);

export default router;
