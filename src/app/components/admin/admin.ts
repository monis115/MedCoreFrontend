import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { ApiService } from '../../services/api';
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

  constructor(
    private fb: FormBuilder,
    private apiService: ApiService,
    private route: ActivatedRoute,
    private router: Router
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
    this.apiService.getHospitalInfo().subscribe(data => {
      this.hospital = data;
      if (data) {
        this.hospitalForm.patchValue(data);
      }
    });
  }

  updateHospital() {
    if (this.hospitalForm.valid) {
      this.apiService.updateHospitalInfo(this.hospitalForm.value).subscribe({
        next: (updated) => {
          this.hospital = updated;
          alert('Hospital Info Updated!');
        },
        error: (err) => alert('Failed to update hospital info')
      });
    }
  }

  // Patient Logic
  loadPatients() {
    this.apiService.getPatients().subscribe(data => this.patients = data);
  }

  deletePatient(id?: number) {
    if (id && confirm('Delete this patient?')) {
      this.apiService.deletePatient(id).subscribe(() => {
        this.patients = this.patients.filter(p => p.id !== id);
      });
    }
  }
}
