import { Routes } from '@angular/router';
import { SetupComponent } from './components/setup/setup';
import { DashboardComponent } from './components/dashboard/dashboard';
import { RegistrationComponent } from './components/registration/registration';
import { BillingComponent } from './components/billing/billing';
import { AdminComponent } from './components/admin/admin';
import { DoctorsComponent } from './components/doctors/doctors';
import { setupGuard } from './guards/setup.guard';
import { authGuard } from './guards/auth.guard';

export const routes: Routes = [
    { path: '', component: DashboardComponent, canActivate: [authGuard] },
    { path: 'setup', component: SetupComponent, canActivate: [setupGuard] },
    { path: 'registration', component: RegistrationComponent, canActivate: [authGuard] },
    { path: 'billing', component: BillingComponent, canActivate: [authGuard] },
    { path: 'charges', loadComponent: () => import('./components/charges/charges').then(m => m.ChargesMasterComponent), canActivate: [authGuard] },
    { path: 'admin', component: AdminComponent, canActivate: [authGuard] },
    { path: 'doctors', component: DoctorsComponent, canActivate: [authGuard] },
    { path: '**', redirectTo: '' }
];
