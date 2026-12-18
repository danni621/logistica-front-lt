// En AWS el frontend (S3 + CloudFront) y la API comparten dominio: /api se enruta por CloudFront.
export const environment = {
  production: true,
  apiUrl: '/api',
};
