import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { ApiService } from '../../services/api';

@Component({
  selector: 'app-dashboard',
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

  constructor(private apiService: ApiService) { }

  ngOnInit() {
    this.apiService.getHospitalInfo().subscribe(info => {
      if (info) {
        if (info.name) this.hospitalName = info.name;
        if (info.address) this.hospitalAddress = info.address;
      }
    });

    this.apiService.getPatients().subscribe(data => {
      this.patientCount = data ? data.length : 0;
    });

    this.apiService.getDoctors().subscribe(data => {
      this.doctorCount = data ? data.length : 0;
    });
  }
}
