// Startup checks so the server never runs in production with placeholder secrets.
export function validateEnv(env) {
  const errors = [];
  for (const k of ['MONGO_URI', 'JWT_SECRET', 'JWT_REFRESH_SECRET', 'CLIENT_URL'])
    if (!env[k]) errors.push(`${k} is not set`);
  if (env.JWT_SECRET && env.JWT_SECRET === env.JWT_REFRESH_SECRET) errors.push('JWT_SECRET and JWT_REFRESH_SECRET must be different');
  if (env.NODE_ENV === 'production') {
    for (const k of ['JWT_SECRET', 'JWT_REFRESH_SECRET'])
      if (!env[k] || env[k].length < 32 || /change_?me/i.test(env[k])) errors.push(`${k} must be a random string of 32+ characters in production`);
    if (env.DEMO_PAYMENTS !== 'false') errors.push('DEMO_PAYMENTS must be "false" in production');
    for (const k of ['RAZORPAY_KEY_ID', 'RAZORPAY_KEY_SECRET', 'RAZORPAY_WEBHOOK_SECRET'])
      if (!env[k] || /xxx/i.test(env[k])) errors.push(`${k} must be set to real Razorpay keys in production`);
    if (env.ADMIN_PASSWORD && /change_?me/i.test(env.ADMIN_PASSWORD)) errors.push('ADMIN_PASSWORD must be changed in production');
  }
  return errors;
}
