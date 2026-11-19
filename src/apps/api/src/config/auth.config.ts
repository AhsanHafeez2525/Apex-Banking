export const authConfig = () => ({
  auth: {
    jwtSecret: process.env.JWT_SECRET,
    jwtExpiry: process.env.JWT_EXPIRY ?? '15m',
    refreshTokenExpiry: process.env.REFRESH_TOKEN_EXPIRY ?? '30d',
    otpLength: 6,
    otpExpiry: 300,
    maxOtpAttempts: 3,
  },
});
