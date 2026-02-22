import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { ApiService } from '../services/api';
import { map, catchError } from 'rxjs/operators';
import { of } from 'rxjs';

/**
 * Prevents access to /setup if the hospital profile already exists.
 * If hospital info is found → redirect to dashboard.
 * If no info or error → allow access to setup.
 */
export const setupGuard: CanActivateFn = () => {
    const apiService = inject(ApiService);
    const router = inject(Router);

    return apiService.getHospitalInfo().pipe(
        map(info => {
            if (info && info.name) {
                // Hospital already configured, redirect to dashboard
                return router.createUrlTree(['/']);
            }
            // No hospital info, allow setup
            return true;
        }),
        catchError(() => {
            // API error (backend may be down), allow setup page
            return of(true);
        })
    );
};
