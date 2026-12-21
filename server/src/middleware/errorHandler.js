export const notFoundHandler = (_req, res) => {
  res.status(404).json({ error: 'Route not found.' });
};

export const errorHandler = (err, _req, res, _next) => {
  if (
    err?.type === 'entity.parse.failed' ||
    (err instanceof SyntaxError && err.status === 400 && 'body' in err)
  ) {
    return res.status(400).json({ error: 'Malformed JSON in request body.' });
  }

  if (err?.name === 'ValidationError') {
    const messages = Object.values(err.errors || {}).map(
      (fieldError) => fieldError.message
    );
    return res.status(400).json({
      error: messages.join(' ') || 'Validation failed.',
    });
  }

  if (err?.name === 'CastError') {
    return res.status(400).json({ error: 'Invalid ID or field value.' });
  }

  if (err?.code === 11000) {
    return res.status(400).json({
      error: 'A record with that unique value already exists.',
    });
  }

  if (err?.status >= 400 && err?.status < 500) {
    return res.status(err.status).json({ error: err.message });
  }

  console.error('Unhandled server error:', err?.message || 'Unknown error');
  return res.status(500).json({ error: 'Internal server error.' });
};
