import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { ApiService } from '../../services/api';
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
  currentDate = new Date();

  constructor(private fb: FormBuilder, private apiService: ApiService) {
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
      this.apiService.addPatient(this.patientForm.value).subscribe({
        next: (patient) => {
          this.lastRegisteredPatient = patient;
          // Use timestamp as ID if DB ID is missing for demo, but DB usually provides ID.
          this.registrationId = patient.id || Date.now();
          this.showSlip = true;
          this.patientForm.reset({ gender: 'Male' });

          // Allow UI to update before printing
          setTimeout(() => window.print(), 500);
        },
        error: (err) => console.error('Registration failed', err)
      });
    }
  }

  closeSlip() {
    this.showSlip = false;
    this.lastRegisteredPatient = undefined;
  }
}
