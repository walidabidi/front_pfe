export const environment = {
  production: true,
  // En prod : Nginx fait le proxy /api/ → Spring Boot (172.17.13.50:8080)
  // Angular utilise une URL relative → pas besoin de l'IP ici
  apiUrl: '/api'
};
