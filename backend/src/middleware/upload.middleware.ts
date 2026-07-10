import multer from 'multer';
import { Request } from 'express';
import { AppError } from '../types/errors';
import { config } from '../config';

const storage = multer.memoryStorage();

function fileFilter(req: Request, file: Express.Multer.File, cb: multer.FileFilterCallback) {
  // Validate file extension
  if (!file.originalname.match(/\.(csv)$/i)) {
    return cb(new AppError('Only CSV files are supported. Please upload a .csv file.', 400, 'INVALID_FILE_TYPE'));
  }
  
  // Validate mimetype
  if (file.mimetype !== 'text/csv' && file.mimetype !== 'application/vnd.ms-excel') {
    return cb(new AppError('Only CSV files are supported. Please upload a .csv file.', 400, 'INVALID_FILE_TYPE'));
  }
  
  cb(null, true);
}

export const uploadMiddleware = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: config.maxFileSizeMb * 1024 * 1024,
  },
});
export { multer };
