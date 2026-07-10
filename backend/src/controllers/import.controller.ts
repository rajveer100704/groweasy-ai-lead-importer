import { Request, Response, NextFunction } from 'express';
import { importLeads } from '../services/lead-import.service';
import { AppError } from '../types/errors';
import { logger } from '../utils/logger';

export async function handleImport(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const file = req.file;
    if (!file) {
      throw new AppError('No file uploaded. Please include a CSV file in the request.', 400, 'NO_FILE');
    }

    const response = await importLeads(file.buffer);
    logger.info({ event: 'summary_generated', total: response.summary.total, imported: response.summary.imported });
    res.status(200).json(response);
  } catch (err) {
    next(err);
  }
}
