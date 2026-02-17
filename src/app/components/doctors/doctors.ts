import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { ApiService } from '../../services/api';
import { Doctor } from '../../models/medcore.models';

@Component({
  selector: 'app-doctors',
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  templateUrl: './doctors.html',
  styleUrl: './doctors.css'
})
export class DoctorsComponent implements OnInit {
  doctors: Doctor[] = [];
  doctorForm: FormGroup;

  constructor(private fb: FormBuilder, private apiService: ApiService) {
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
    this.apiService.getDoctors().subscribe(data => this.doctors = data);
  }

  addDoctor() {
    if (this.doctorForm.valid) {
      this.apiService.addDoctor(this.doctorForm.value).subscribe({
        next: (newDoc) => {
          this.doctors.push(newDoc);
          this.doctorForm.reset({ consultationFee: 0 });
        },
        error: (err) => console.error('Error adding doctor', err)
      });
    }
  }

  deleteDoctor(id?: number) {
    if (id && confirm('Delete this doctor?')) {
      this.apiService.deleteDoctor(id).subscribe(() => {
        this.doctors = this.doctors.filter(d => d.id !== id);
      });
    }
  }
}
