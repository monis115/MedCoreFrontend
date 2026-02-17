import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { ApiService } from '../../services/api';

@Component({
  selector: 'app-setup',
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './setup.html',
  styleUrl: './setup.css'
})
export class SetupComponent {
  setupForm: FormGroup;
  isSubmitting = false;

  constructor(private fb: FormBuilder, private apiService: ApiService, private router: Router) {
    this.setupForm = this.fb.group({
      name: ['', Validators.required],
      address: ['', Validators.required],
      phone: ['', Validators.required]
    });
  }

  initializeSystem() {
    if (this.setupForm.valid) {
      this.isSubmitting = true;
      this.apiService.addHospitalInfo(this.setupForm.value).subscribe({
        next: (data) => {
          console.log('System Initialized', data);
          this.router.navigate(['/']); // Redirect to Dashboard
        },
        error: (err) => {
          console.error('Initialization failed', err);
          this.isSubmitting = false;
        }
      });
    }
  }
}
