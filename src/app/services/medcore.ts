import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { Hospital, Doctor, Patient } from '../models/medcore.models';

@Injectable({
  providedIn: 'root'
})
export class MedcoreService {

  private apiUrl: string;

  constructor(private http: HttpClient) {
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

  // Doctors
  getDoctors(): Observable<Doctor[]> {
    return this.http.get<Doctor[]>(`${this.apiUrl}/doctors`).pipe(catchError(this.handleError));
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
