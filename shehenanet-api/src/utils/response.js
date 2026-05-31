function success(res, data = null, message = "OK", statusCode = 200, meta = undefined) {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
    ...(meta ? { meta } : {}),
  });
}

function created(res, data = null, message = "Created") {
  return success(res, data, message, 201);
}

function noContent(res) {
  return res.status(204).send();
}

module.exports = { success, created, noContent };
