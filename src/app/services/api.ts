import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { Hospital, Doctor, Patient, ChargesList } from '../models/medcore.models';

@Injectable({
  providedIn: 'root'
})
export class ApiService {

  private apiUrl: string;

  constructor(private http: HttpClient) {
    // In Electron (file:// or app:// protocol), always use localhost backend
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    if (origin.startsWith('file://') || origin.startsWith('app://') || (typeof window !== 'undefined' && (window as any)?.electronAPI)) {
      this.apiUrl = 'http://localhost:8081/api';
    } else {
      this.apiUrl = 'http://localhost:8081/api';
    }
  }

  // Hospital
  getHospitalInfo(): Observable<Hospital> {
    return this.http.get<Hospital>(`${this.apiUrl}/hospital/info`).pipe(catchError(this.handleError));
  }

  updateHospitalInfo(hospital: Hospital): Observable<Hospital> {
    return this.http.put<Hospital>(`${this.apiUrl}/hospital/update`, hospital).pipe(catchError(this.handleError));
  }

  // Setup (Creation of Hospital Info)
  addHospitalInfo(hospital: Hospital): Observable<Hospital> {
    // User implementation plan mentions POST /api/hospital/add for setup
    return this.http.post<Hospital>(`${this.apiUrl}/hospital/add`, hospital).pipe(catchError(this.handleError));
  }


  // Doctors
  getDoctors(activeOnly = false): Observable<Doctor[]> {
    // If backend supports filtering, append query param. Assuming basic GET for now as per initial spec, 
    // but the prompt mentions "GET /api/doctors?activeOnly=true".
    // I will append it if activeOnly is true.
    let url = `${this.apiUrl}/doctors`;
    if (activeOnly) {
      // Note: Spring Boot backend might need this param handling. 
      // If the backend doesn't support it, it might ignore it.
      // User prompt implies it exists or should be simulated.
      // Given "Backend API Context" didn't explicitly list it but prompt requirement asked for it.
      // I'll add the param.
      url += '?activeOnly=true';
    }
    return this.http.get<Doctor[]>(url).pipe(catchError(this.handleError));
  }

  addDoctor(doctor: Doctor): Observable<Doctor> {
    return this.http.post<Doctor>(`${this.apiUrl}/doctors/add`, doctor).pipe(catchError(this.handleError));
  }

  updateDoctor(id: number, doctor: Doctor): Observable<Doctor> {
    return this.http.put<Doctor>(`${this.apiUrl}/doctors/update/${id}`, doctor).pipe(catchError(this.handleError));
  }

  deleteDoctor(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/doctors/delete/${id}`).pipe(catchError(this.handleError));
  }

  // Patients
  getPatients(): Observable<Patient[]> {
    return this.http.get<Patient[]>(`${this.apiUrl}/patients`).pipe(catchError(this.handleError));
  }

  addPatient(patient: Patient): Observable<Patient> {
    return this.http.post<Patient>(`${this.apiUrl}/patients/add`, patient).pipe(catchError(this.handleError));
  }

  updatePatient(id: number, patient: Patient): Observable<Patient> {
    return this.http.put<Patient>(`${this.apiUrl}/patients/update/${id}`, patient).pipe(catchError(this.handleError));
  }

  deletePatient(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/patients/delete/${id}`).pipe(catchError(this.handleError));
  }


  // Charges List works
  getAllChargesLists(): Observable<ChargesList[]> {
    return this.http.get<ChargesList[]>(`${this.apiUrl}/charges`).pipe(catchError(this.handleError));
  }

  addChargesList(chargesList: ChargesList): Observable<ChargesList> {
    return this.http.post<ChargesList>(`${this.apiUrl}/charges/add`, chargesList).pipe(catchError(this.handleError));
  }

  updateChargesList(id: number, chargesList: ChargesList): Observable<ChargesList> {
    return this.http.put<ChargesList>(`${this.apiUrl}/charges/update/${id}`, chargesList).pipe(catchError(this.handleError));
  }

  deleteChargesList(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/charges/delete/${id}`).pipe(catchError(this.handleError));
  }

  // Bills
  generateBill(bill: any): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/bills/generate`, bill).pipe(catchError(this.handleError));
  }


  private handleError(error: HttpErrorResponse) {
    let errorMessage = 'An unknown error occurred!';
    if (typeof ErrorEvent !== 'undefined' && error.error instanceof ErrorEvent) {
      // Client-side error
      errorMessage = `Error: ${error.error.message}`;
    } else {
      // Server-side error
      errorMessage = `Error Code: ${error.status}\nMessage: ${error.message}`;
    }
    console.error(errorMessage);
    return throwError(() => new Error(errorMessage));
  }
}
