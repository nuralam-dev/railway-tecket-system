import type { ErrorRequestHandler } from 'express';
import { ZodError } from 'zod';

export class HttpError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    public readonly title: string,
  ) {
    super(title);
  }
}

export const errorHandler: ErrorRequestHandler = (error: unknown, _request, response, next) => {
  if (response.headersSent) {
    next(error);
    return;
  }

  let status = 500;
  let code = 'internal_error';
  let title = 'Internal Server Error';

  if (error instanceof HttpError) {
    ({ status, code, title } = error);
  } else if (error instanceof ZodError) {
    status = 400;
    code = 'validation_error';
    title = 'Invalid request input';
  } else if (typeof error === 'object' && error !== null && 'type' in error) {
    // Never return parser messages: they can include the submitted body.
    switch (error.type) {
      case 'entity.too.large':
        status = 413;
        code = 'payload_too_large';
        title = 'Payload Too Large';
        break;
      case 'entity.parse.failed':
      case 'request.aborted':
      case 'request.size.invalid':
        status = 400;
        code = 'invalid_json';
        title = 'Invalid JSON request body';
        break;
      case 'encoding.unsupported':
      case 'charset.unsupported':
        status = 415;
        code = 'unsupported_media_type';
        title = 'Unsupported Media Type';
        break;
    }
  }

  if (status === 500) console.error('Unhandled request error.');

  response.status(status).type('application/problem+json').json({
    type: 'about:blank',
    title,
    status,
    code,
  });
};
