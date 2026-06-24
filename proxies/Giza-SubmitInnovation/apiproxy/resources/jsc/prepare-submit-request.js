var requiredFieldsProperty = properties.requiredFields || '';
var requiredFields = requiredFieldsProperty.split(',');
var rawBody = request.content;
var correlationId = context.getVariable('messageid') || '';
var formId = context.getVariable('submit.form_id');
var validationErrors = [];
var payload = null;

function trim(value) {
  return String(value).replace(/^\s+|\s+$/g, '');
}

function addError(field, message) {
  validationErrors.push({
    field: field,
    message: message
  });
}

if (!formId) {
  addError('form_id', 'Form id is not configured in KVM Giza-SubmitInnovation.');
}

if (!rawBody || trim(rawBody) === '') {
  addError('body', 'Request body is required.');
} else {
  try {
    payload = JSON.parse(rawBody);
  } catch (e) {
    addError('body', 'Request body must be valid JSON.');
  }
}

if (payload !== null) {
  if (Object.prototype.toString.call(payload) !== '[object Object]' || payload instanceof Array) {
    addError('body', 'Request body must be a JSON object.');
  } else {
    for (var i = 0; i < requiredFields.length; i += 1) {
      var field = trim(requiredFields[i]);
      if (field && (!payload.hasOwnProperty(field) || payload[field] === null || trim(payload[field]) === '')) {
        addError(field, field + ' is required.');
      }
    }

    if (payload.submitterEmail && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(payload.submitterEmail))) {
      addError('submitterEmail', 'submitterEmail must be a valid email address.');
    }
  }
}

if (validationErrors.length > 0) {
  context.setVariable('submit.validation.failed', true);
  context.setVariable('submit.error.payload', JSON.stringify({
    status: 'error',
    code: 'validation_failed',
    message: 'The submission request is invalid.',
    correlationId: correlationId,
    details: validationErrors
  }));
} else {
  payload.formId = formId;
  payload.correlationId = correlationId;
  request.content = JSON.stringify(payload);
  context.setVariable('submit.validation.failed', false);
}
