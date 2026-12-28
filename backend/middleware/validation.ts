import type { NextFunction, Request, Response } from 'express';

const reject = (res: Response, message: string) =>
  res.status(400).json({ error: message });

const parsePositiveInteger = (value: unknown) => {
  if (typeof value !== 'string' || !/^\d+$/.test(value)) return null;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
};

const parseNonNegativeInteger = (value: unknown) => {
  if (typeof value !== 'string' || !/^\d+$/.test(value)) return null;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed >= 0 ? parsed : null;
};

const parseCoordinate = (value: unknown) => {
  if (typeof value !== 'string' || !/^-?\d+(?:\.\d+)?$/.test(value)) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

export const validateSearchQuery = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const query = req.query.q;
  if (typeof query !== 'string' || query.trim().length === 0) {
    reject(res, 'Missing or invalid query parameter q');
    return;
  }
  if (query.length > 100 || /[\x00-\x1f%_]/.test(query)) {
    reject(res, 'Invalid search query');
    return;
  }

  if (req.query.limit !== undefined) {
    const limit = parsePositiveInteger(req.query.limit);
    if (limit === null || limit > 100) {
      reject(res, 'Invalid limit parameter');
      return;
    }
  }

  if (req.query.offset !== undefined) {
    const offset = parseNonNegativeInteger(req.query.offset);
    if (offset === null || offset > 100_000) {
      reject(res, 'Invalid offset parameter');
      return;
    }
  }

  next();
};

export const validateMedicineId = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const medicineId = parsePositiveInteger(req.params.id);
  if (medicineId === null) {
    reject(res, 'Invalid medicine id');
    return;
  }
  next();
};

export const validateGeoQuery = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const lat = parseCoordinate(req.query.lat);
  const lng = parseCoordinate(req.query.lng);
  if (lat === null || lng === null || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    reject(res, 'Invalid lat/lng parameters');
    return;
  }

  if (req.query.medicine_id !== undefined) {
    const medicineId = parsePositiveInteger(req.query.medicine_id);
    if (medicineId === null) {
      reject(res, 'Invalid medicine_id parameter');
      return;
    }
  }

  next();
};

export const validateOptionalGeoQuery = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const hasLat = req.query.lat !== undefined;
  const hasLng = req.query.lng !== undefined;
  if (hasLat !== hasLng) {
    reject(res, 'lat and lng must be provided together');
    return;
  }

  if (hasLat && hasLng) {
    const lat = parseCoordinate(req.query.lat);
    const lng = parseCoordinate(req.query.lng);
    if (
      lat === null ||
      lng === null ||
      lat < -90 ||
      lat > 90 ||
      lng < -180 ||
      lng > 180
    ) {
      reject(res, 'Invalid lat/lng values');
      return;
    }
  }

  next();
};
