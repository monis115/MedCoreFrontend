import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { ApiService } from '../../services/api';
import { NotificationService } from '../../services/notification.service';
import { Hospital, Patient } from '../../models/medcore.models';

@Component({
  selector: 'app-admin',
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  templateUrl: './admin.html',
  styleUrl: './admin.css'
})
export class AdminComponent implements OnInit {
  activeTab: 'hospital' | 'patients' = 'hospital';

  hospitalForm: FormGroup;

  hospital?: Hospital;
  patients: Patient[] = [];
  isLoadingPatients = true;

  // Inline delete confirmation
  confirmDeleteId?: number;

  constructor(
    private fb: FormBuilder,
    private apiService: ApiService,
    private route: ActivatedRoute,
    private router: Router,
    private notify: NotificationService
  ) {
    this.hospitalForm = this.fb.group({
      name: ['', Validators.required],
      address: ['', Validators.required],
      phone: ['', Validators.required]
    });
  }

  ngOnInit(): void {
    this.route.queryParams.subscribe(params => {
      if (params['tab'] && (params['tab'] === 'hospital' || params['tab'] === 'patients')) {
        this.activeTab = params['tab'];
      }
    });

    this.loadAllData();
  }

  setTab(tab: 'hospital' | 'patients') {
    this.activeTab = tab;
    // Update URL without reloading to keep state sync with bookmark/refresh if needed
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { tab: tab },
      queryParamsHandling: 'merge'
    });
  }

  loadAllData() {
    this.loadHospital();
    this.loadPatients();
  }

  // Hospital Logic
  loadHospital() {
    this.apiService.getHospitalInfo().subscribe({
      next: (data) => {
        this.hospital = data;
        if (data) {
          this.hospitalForm.patchValue(data);
        }
      },
      error: () => this.notify.error('Failed to load hospital info')
    });
  }

  updateHospital() {
    if (this.hospitalForm.valid) {
      this.apiService.updateHospitalInfo(this.hospitalForm.value).subscribe({
        next: (updated) => {
          this.hospital = updated;
          this.notify.success('Hospital info updated successfully!');
        },
        error: () => this.notify.error('Failed to update hospital info')
      });
    }
  }

  // Patient Logic
  loadPatients() {
    this.isLoadingPatients = true;
    this.apiService.getPatients().subscribe({
      next: (data) => {
        this.patients = data;
        this.isLoadingPatients = false;
      },
      error: () => {
        this.notify.error('Failed to load patients');
        this.isLoadingPatients = false;
      }
    });
  }

  confirmDelete(id?: number) {
    this.confirmDeleteId = id;
  }

  cancelDelete() {
    this.confirmDeleteId = undefined;
  }

  deletePatient(id?: number) {
    if (id) {
      this.apiService.deletePatient(id).subscribe({
        next: () => {
          this.patients = this.patients.filter(p => p.id !== id);
          this.confirmDeleteId = undefined;
          this.notify.success('Patient deleted');
        },
        error: () => this.notify.error('Failed to delete patient')
      });
    }
  }
}
