import { Component, OnInit, Inject, PLATFORM_ID } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { RouterModule } from '@angular/router';
import { ApiService } from '../../services/api';
import { NotificationService } from '../../services/notification.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css'
})
export class DashboardComponent implements OnInit {
  hospitalName: string = 'Hospital Management System';
  hospitalAddress: string = '';
  currentDate: Date = new Date();
  patientCount: number = 0;
  doctorCount: number = 0;

  public isBrowser: boolean;

  constructor(
    private apiService: ApiService,
    private notify: NotificationService,
    @Inject(PLATFORM_ID) platformId: Object
  ) {
    this.isBrowser = isPlatformBrowser(platformId);
  }

  ngOnInit() {
    this.apiService.getHospitalInfo().subscribe({
      next: (info) => {
        if (info) {
          if (info.name) this.hospitalName = info.name;
          if (info.address) this.hospitalAddress = info.address;
        }
      },
      error: () => this.notify.error('Failed to connect to backend')
    });

    this.apiService.getPatients().subscribe({
      next: (data) => this.patientCount = data ? data.length : 0,
      error: () => { }
    });

    this.apiService.getDoctors().subscribe({
      next: (data) => this.doctorCount = data ? data.length : 0,
      error: () => { }
    });
  }
}
