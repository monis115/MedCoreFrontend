import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { ApiService } from '../../services/api';
import { NotificationService } from '../../services/notification.service';
import { Patient } from '../../models/medcore.models';

@Component({
  selector: 'app-registration',
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  templateUrl: './registration.html',
  styleUrl: './registration.css'
})
export class RegistrationComponent {
  patientForm: FormGroup;
  lastRegisteredPatient?: Patient;
  registrationId?: number;
  showSlip = false;
  isSubmitting = false;
  currentDate = new Date();

  constructor(
    private fb: FormBuilder,
    private apiService: ApiService,
    private notify: NotificationService
  ) {
    this.patientForm = this.fb.group({
      name: ['', Validators.required],
      age: ['', [Validators.required, Validators.min(0)]],
      gender: ['Male', Validators.required],
      address: ['', Validators.required],
      phone: ['', Validators.required]
    });
  }

  registerPatient() {
    if (this.patientForm.valid) {
      this.isSubmitting = true;
      this.apiService.addPatient(this.patientForm.value).subscribe({
        next: (patient) => {
          this.lastRegisteredPatient = patient;
          this.registrationId = patient.id || Date.now();
          this.showSlip = true;
          this.isSubmitting = false;
          this.patientForm.reset({ gender: 'Male' });
          this.notify.success('Patient registered successfully!');
        },
        error: (err) => {
          console.error('Registration failed', err);
          this.isSubmitting = false;
          this.notify.error('Registration failed. Please check the backend connection.');
        }
      });
    }
  }

  printSlip() {
    setTimeout(() => window.print(), 300);
  }

  closeSlip() {
    this.showSlip = false;
    this.lastRegisteredPatient = undefined;
  }
}
