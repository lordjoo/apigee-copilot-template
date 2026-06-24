var statusCode = context.getVariable('response.status.code') || 200;
var correlationId = context.getVariable('messageid') || '';
var backendContent = response.content;
var parsedBackend = null;

if (backendContent) {
  try {
    parsedBackend = JSON.parse(backendContent);
  } catch (e) {
    parsedBackend = backendContent;
  }
}

response.headers['Content-Type'] = 'application/json';
response.content = JSON.stringify({
  status: 'success',
  code: 'innovation_submitted',
  message: 'Innovation submitted successfully.',
  correlationId: correlationId,
  backendStatus: statusCode,
  data: parsedBackend
});
