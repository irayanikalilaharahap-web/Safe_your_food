// Error dengan kode status HTTP. Pesan dikirim ke frontend apa adanya.
class HttpError extends Error {
  constructor(status, message, data = {}) { super(message); this.status = status; this.data = data; }
}
const fail = (status, message, data) => { throw new HttpError(status, message, data); };

// Bungkus handler async supaya error masuk ke error handler Express
const wrap = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

module.exports = { HttpError, fail, wrap };
