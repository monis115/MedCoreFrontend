import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { ApiService } from '../../services/api';
import { Hospital, Doctor, Patient, Bill, BillItem, ChargesList } from '../../models/medcore.models';

@Component({
  selector: 'app-billing',
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './billing.html',
  styleUrl: './billing.css'
})
export class BillingComponent implements OnInit {
  hospital?: Hospital;
  doctors: Doctor[] = [];
  patients: Patient[] = [];
  chargesList: ChargesList[] = [];

  selectedDoctorId?: number;
  selectedPatientId?: number;

  selectedDoctor?: Doctor;
  selectedPatient?: Patient;

  // Searchable Patient Dropdown
  patientSearchTerm: string = '';
  showPatientDropdown: boolean = false;
  filteredPatients: Patient[] = [];

  billDate: Date = new Date();
  billGenerated = false;
  isLoading = false;

  // Billing Items Logic
  billItems: BillItem[] = [];
  searchTerm: string = '';

  // Custom Item Logic
  newCustomItemName: string = '';
  newCustomItemCost: number = 0;

  constructor(private apiService: ApiService) { }

  ngOnInit(): void {
    this.loadData();
  }

  loadData() {
    this.apiService.getHospitalInfo().subscribe(data => this.hospital = data);
    this.apiService.getDoctors(true).subscribe(data => this.doctors = data); // Active doctors only
    this.apiService.getPatients().subscribe(data => {
      this.patients = data || [];
      this.filteredPatients = this.patients; // Initialize filtered list
    });
    this.apiService.getAllChargesLists().subscribe(data => this.chargesList = data);
  }

  onDoctorSelect() {
    this.selectedDoctor = this.doctors.find(d => d.id == this.selectedDoctorId);
  }

  onPatientSelect() {
    this.selectedPatient = this.patients.find(p => p.id == this.selectedPatientId);
    if (this.selectedPatient) {
      this.patientSearchTerm = `${this.selectedPatient.name} (${this.selectedPatient.age}yo, ${this.selectedPatient.gender})`;
    }
  }

  // --- Patient Search Logic ---
  filterPatients() {
    if (!this.patientSearchTerm) {
      this.filteredPatients = this.patients;
    } else {
      const term = this.patientSearchTerm.toLowerCase();
      this.filteredPatients = this.patients.filter(p =>
        p.name.toLowerCase().includes(term) ||
        p.phone.includes(term)
      );
    }
    this.showPatientDropdown = true;
  }

  selectPatient(patient: Patient) {
    this.selectedPatient = patient;
    this.selectedPatientId = patient.id;
    this.patientSearchTerm = `${patient.name} (${patient.age}yo, ${patient.gender})`;
    this.showPatientDropdown = false;
  }

  onPatientInputFocus() {
    this.showPatientDropdown = true;
    // If no search term, show all, otherwise keep filtered
    if (!this.patientSearchTerm) {
      this.filteredPatients = this.patients;
    }
  }

  onPatientInputBlur() {
    setTimeout(() => {
      this.showPatientDropdown = false;
    }, 200);
  }

  // Filtered Charges for List
  get filteredCharges() {
    return this.chargesList.filter(c =>
      c.itemName.toLowerCase().includes(this.searchTerm.toLowerCase())
    );
  }

  isChargeSelected(charge: ChargesList): boolean {
    return this.billItems.some(item => item.itemName === charge.itemName);
  }

  toggleCharge(charge: ChargesList) {
    const existingIndex = this.billItems.findIndex(item => item.itemName === charge.itemName);

    if (existingIndex > -1) {
      // Remove
      this.billItems.splice(existingIndex, 1);
    } else {
      // Add
      const newItem: BillItem = {
        itemName: charge.itemName,
        cost: charge.value
      };
      this.billItems.push(newItem);
    }
  }

  addCustomItem() {
    if (this.newCustomItemName && this.newCustomItemCost >= 0) {
      this.billItems.push({
        itemName: this.newCustomItemName,
        cost: this.newCustomItemCost
      });
      this.newCustomItemName = '';
      this.newCustomItemCost = 0;
    }
  }

  removeBillItem(index: number) {
    this.billItems.splice(index, 1);
  }

  calculateTotal(): number {
    let total = 0;
    if (this.selectedDoctor) {
      total += this.selectedDoctor.consultationFee;
    }
    this.billItems.forEach(item => total += item.cost);
    return total;
  }

  generateBill() {
    if (this.selectedDoctor && this.selectedPatient) {
      this.isLoading = true;
      // Create Bill object payload
      const billPayload: Bill = {
        patientId: this.selectedPatientId!,
        doctorId: this.selectedDoctorId!,
        totalAmount: this.calculateTotal(),
        billItems: this.billItems
      };

      this.apiService.generateBill(billPayload).subscribe({
        next: (response) => {
          this.isLoading = false;
          this.billGenerated = true;
          this.billDate = new Date();
          // Optionally store the response if it contains generated ID or PDF path
        },
        error: (err) => {
          console.error('Error generating bill', err);
          this.isLoading = false;
        }
      });
    }
  }

  printBill() {
    // If running inside Electron, use native PDF opener
    if ((window as any).electronAPI) {
      // For future: when backend returns a PDF path, use:
      // (window as any).electronAPI.openPdf(response.pdfPath);
      window.print();
    } else {
      window.print();
    }
  }
}
