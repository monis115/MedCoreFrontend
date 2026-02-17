import { Routes } from '@angular/router';
import { SetupComponent } from './components/setup/setup';
import { DashboardComponent } from './components/dashboard/dashboard';
import { RegistrationComponent } from './components/registration/registration';
import { BillingComponent } from './components/billing/billing';
import { AdminComponent } from './components/admin/admin';
import { DoctorsComponent } from './components/doctors/doctors';

export const routes: Routes = [
    { path: '', component: DashboardComponent },
    { path: 'setup', component: SetupComponent },
    { path: 'registration', component: RegistrationComponent },
    { path: 'billing', component: BillingComponent },
    { path: 'charges', loadComponent: () => import('./components/charges/charges').then(m => m.ChargesMasterComponent) },
    { path: 'admin', component: AdminComponent },
    { path: 'doctors', component: DoctorsComponent },
    { path: '**', redirectTo: '' }
];
