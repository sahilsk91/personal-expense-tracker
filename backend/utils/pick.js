/** Pick only allowed keys from an object (whitelist sanitisation). */
const pick = (obj, keys) => {
  const out = {};
  for (const key of keys) {
    if (obj && Object.prototype.hasOwnProperty.call(obj, key) && obj[key] !== undefined) {
      out[key] = obj[key];
    }
  }
  return out;
};

module.exports = { pick };
