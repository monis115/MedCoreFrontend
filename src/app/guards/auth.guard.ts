import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { ApiService } from '../services/api';
import { map, catchError } from 'rxjs/operators';
import { of } from 'rxjs';

/**
 * Protects all routes except /setup.
 * If no hospital profile exists → redirect to /setup.
 * If hospital info is found → allow navigation.
 */
export const authGuard: CanActivateFn = () => {
    const apiService = inject(ApiService);
    const router = inject(Router);

    return apiService.getHospitalInfo().pipe(
        map(info => {
            if (info && info.name) {
                return true;
            }
            // No hospital info, redirect to setup
            return router.createUrlTree(['/setup']);
        }),
        catchError(() => {
            // API error, redirect to setup
            return of(router.createUrlTree(['/setup']));
        })
    );
};
