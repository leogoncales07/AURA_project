import express from 'express';
import { getLibraryContent } from '../controladores/libraryController.js';

const router = express.Router();

router.get('/content', getLibraryContent);

export default router;
