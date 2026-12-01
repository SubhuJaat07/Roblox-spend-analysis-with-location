# Location demo

Run `npm install`, configure the environment variables below in the hosting
platform, then run `npm start`. Do not commit credentials to this repository.

- `MC_CUSTOMER_ID` and `MC_AUTH_TOKEN`: MessageCentral credentials. The SMS
  routes return 503 when they are absent.
- `WEBHOOK_URL` and `WEBHOOK_URL_2`: optional notification endpoints.
- `TRUST_PROXY_HOPS`: optional exact count of trusted reverse-proxy hops. Leave
  at 0 unless the hosting platform's proxy topology is known.

OTP sends and verification attempts are limited per IP and per phone. The
limiter and pending sessions are in memory; multiple replicas or restarts need
a shared rate-limit/session store for consistent enforcement. Configure provider
quotas too. Previously exposed credentials must be revoked with the provider;
removing a value from the current source does not invalidate old copies or Git
history.

Run the offline regression tests with `npm test`.
