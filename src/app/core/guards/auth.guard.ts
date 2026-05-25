import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

/**
 * Guard qui vérifie :
 *  1. L'utilisateur a un token valide
 *  2. La session est vivante (sessionStorage flag)
 *
 * Si le token existe mais que la session n'est plus marquée comme vivante
 * (fermeture navigateur), on nettoie et on redirige vers /login.
 */
export const authGuard: CanActivateFn = () => {
  const auth   = inject(AuthService);
  const router = inject(Router);

  // currentUser est null si clearSession() a été appelé au startup
  if (auth.currentUser() && auth.isLoggedIn()) {
    return true;
  }

  return router.createUrlTree(['/login']);
};
