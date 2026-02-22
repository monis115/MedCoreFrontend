import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { ApiService } from '../../services/api';
import { NotificationService } from '../../services/notification.service';
import { Doctor } from '../../models/medcore.models';

@Component({
  selector: 'app-doctors',
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  templateUrl: './doctors.html',
  styleUrl: './doctors.css'
})
export class DoctorsComponent implements OnInit {
  doctors: Doctor[] = [];
  isLoading = true;
  doctorForm: FormGroup;

  // Inline delete confirmation
  confirmDeleteId?: number;

  constructor(
    private fb: FormBuilder,
    private apiService: ApiService,
    private notify: NotificationService
  ) {
    this.doctorForm = this.fb.group({
      name: ['', Validators.required],
      specialization: ['', Validators.required],
      consultationFee: [0, [Validators.required, Validators.min(0)]]
    });
  }

  ngOnInit(): void {
    this.loadDoctors();
  }

  loadDoctors() {
    this.isLoading = true;
    this.apiService.getDoctors().subscribe({
      next: (data) => {
        this.doctors = data;
        this.isLoading = false;
      },
      error: () => {
        this.notify.error('Failed to load doctors');
        this.isLoading = false;
      }
    });
  }

  addDoctor() {
    if (this.doctorForm.valid) {
      this.apiService.addDoctor(this.doctorForm.value).subscribe({
        next: (newDoc) => {
          this.doctors.push(newDoc);
          this.doctorForm.reset({ consultationFee: 0 });
          this.notify.success('Doctor added successfully!');
        },
        error: () => this.notify.error('Failed to add doctor')
      });
    }
  }

  confirmDelete(id?: number) {
    this.confirmDeleteId = id;
  }

  cancelDelete() {
    this.confirmDeleteId = undefined;
  }

  deleteDoctor(id?: number) {
    if (id) {
      this.apiService.deleteDoctor(id).subscribe({
        next: () => {
          this.doctors = this.doctors.filter(d => d.id !== id);
          this.confirmDeleteId = undefined;
          this.notify.success('Doctor removed');
        },
        error: () => this.notify.error('Failed to delete doctor')
      });
    }
  }
}
