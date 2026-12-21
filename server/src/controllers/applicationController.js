import mongoose from 'mongoose';
import Application, { APPLICATION_STATUSES } from '../models/Application.js';

const ALLOWED_FIELDS = ['company', 'role', 'status', 'platform', 'notes'];

const createHttpError = (status, message) => {
  const err = new Error(message);
  err.status = status;
  return err;
};

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const isPlainObject = (value) =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

const buildPayload = (body, { isUpdate }) => {
  if (!isPlainObject(body)) {
    throw createHttpError(400, 'Request body must be a valid JSON object.');
  }

  const payload = {};

  for (const field of ALLOWED_FIELDS) {
    if (!Object.prototype.hasOwnProperty.call(body, field)) {
      continue;
    }

    const rawValue = body[field];

    if (typeof rawValue !== 'string') {
      throw createHttpError(400, `${field} must be a string.`);
    }

    const trimmed = rawValue.trim();

    if (field === 'company') {
      if (!trimmed) {
        throw createHttpError(400, 'Company name is required.');
      }
      payload.company = trimmed;
    } else if (field === 'role') {
      if (!trimmed) {
        throw createHttpError(400, 'Role title is required.');
      }
      payload.role = trimmed;
    } else if (field === 'status') {
      if (!APPLICATION_STATUSES.includes(trimmed)) {
        throw createHttpError(
          400,
          `Status must be one of: ${APPLICATION_STATUSES.join(', ')}.`
        );
      }
      payload.status = trimmed;
    } else if (field === 'platform') {
      payload.platform = trimmed || 'Campus';
    } else if (field === 'notes') {
      payload.notes = trimmed;
    }
  }

  if (isUpdate && Object.keys(payload).length === 0) {
    throw createHttpError(
      400,
      'Provide at least one allowed field to update.'
    );
  }

  if (!isUpdate) {
    if (!payload.company) {
      throw createHttpError(400, 'Company name is required.');
    }
    if (!payload.role) {
      throw createHttpError(400, 'Role title is required.');
    }
  }

  return payload;
};

export const getApplications = async (req, res, next) => {
  try {
    const allowedQueryParams = ['status', 'q'];
    const unknownParams = Object.keys(req.query).filter(
      (key) => !allowedQueryParams.includes(key)
    );
    if (unknownParams.length > 0) {
      throw createHttpError(
        400,
        `Unknown query parameter(s): ${unknownParams.join(', ')}. Allowed: ${allowedQueryParams.join(', ')}.`
      );
    }

    const filter = {};
    const { status, q } = req.query;

    if (status !== undefined) {
      if (typeof status !== 'string') {
        throw createHttpError(
          400,
          'Query parameter "status" must be a single string value.'
        );
      }

      const trimmedStatus = status.trim();
      if (trimmedStatus) {
        if (!APPLICATION_STATUSES.includes(trimmedStatus)) {
          throw createHttpError(
            400,
            `Invalid status filter. Must be one of: ${APPLICATION_STATUSES.join(', ')}.`
          );
        }
        filter.status = trimmedStatus;
      }
    }

    if (q !== undefined) {
      if (typeof q !== 'string') {
        throw createHttpError(
          400,
          'Query parameter "q" must be a single string value.'
        );
      }

      const trimmedQuery = q.trim();
      if (trimmedQuery) {
        const searchRegex = new RegExp(escapeRegex(trimmedQuery), 'i');
        filter.$or = [{ company: searchRegex }, { role: searchRegex }];
      }
    }

    const applications = await Application.find(filter).sort({ updatedAt: -1 });
    res.status(200).json(applications);
  } catch (err) {
    next(err);
  }
};

export const createApplication = async (req, res, next) => {
  try {
    const payload = buildPayload(req.body, { isUpdate: false });
    const created = await Application.create(payload);
    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
};

export const updateApplication = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      throw createHttpError(400, 'Invalid application ID.');
    }

    const payload = buildPayload(req.body, { isUpdate: true });

    const updated = await Application.findByIdAndUpdate(id, payload, {
      returnDocument: 'after',
      runValidators: true,
    });

    if (!updated) {
      throw createHttpError(404, 'Application not found.');
    }

    res.status(200).json(updated);
  } catch (err) {
    next(err);
  }
};

export const deleteApplication = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      throw createHttpError(400, 'Invalid application ID.');
    }

    const deleted = await Application.findByIdAndDelete(id);

    if (!deleted) {
      throw createHttpError(404, 'Application not found.');
    }

    res.status(200).json({ deleted: true, id: deleted._id.toString() });
  } catch (err) {
    next(err);
  }
};
