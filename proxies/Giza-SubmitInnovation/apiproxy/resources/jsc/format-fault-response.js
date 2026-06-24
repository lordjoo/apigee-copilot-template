var correlationId = context.getVariable('messageid') || '';
var existingPayload = context.getVariable('submit.error.payload');
var currentPayload = response.content;
var faultName = context.getVariable('fault.name') || 'UnexpectedError';
var statusCode = context.getVariable('response.status.code') || context.getVariable('error.status.code') || 500;
var reason = context.getVariable('response.reason.phrase') || context.getVariable('error.reason.phrase') || 'Internal Server Error';
var code = 'proxy_error';
var message = 'The request could not be processed.';

if (existingPayload) {
  response.headers['Content-Type'] = 'application/json';
  response.content = existingPayload;
} else if (currentPayload && /^\s*\{/.test(currentPayload)) {
  response.headers['Content-Type'] = 'application/json';
  response.content = currentPayload;
} else {
  if (String(statusCode) === '401') {
    code = 'unauthorized';
    message = 'Authentication failed or the access token is invalid.';
  } else if (String(statusCode) === '403') {
    code = 'forbidden';
    message = 'The authenticated client is not allowed to perform this operation.';
  } else if (String(statusCode) === '404') {
    code = 'not_found';
    message = 'The requested operation was not found.';
  } else if (String(statusCode).indexOf('5') === 0) {
    code = 'internal_error';
    message = 'An internal error occurred.';
  }

  response.headers['Content-Type'] = 'application/json';
  response.content = JSON.stringify({
    status: 'error',
    code: code,
    message: message,
    correlationId: correlationId,
    details: [
      {
        fault: faultName,
        reason: reason
      }
    ]
  });
}
