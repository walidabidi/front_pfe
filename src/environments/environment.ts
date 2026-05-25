export const environment = {
  production: false,
  // En dev local (sans Docker) : Angular tourne sur localhost:4200
  // Le proxy Angular (proxy.conf.json) redirige /api → localhost:8080
  // donc on utilise une URL relative ici
  apiUrl: '/api'
};
