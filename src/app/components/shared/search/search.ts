import { Component, HostListener, OnInit, ElementRef, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ApiService } from '../../../services/api';
import { Patient } from '../../../models/medcore.models';

@Component({
    selector: 'app-search-palette',
    standalone: true,
    imports: [CommonModule, FormsModule],
    templateUrl: './search.html',
    styleUrl: './search.css'
})
export class SearchPaletteComponent implements OnInit {
    isOpen = false;
    searchTerm = '';
    patients: Patient[] = [];
    filteredResults: Patient[] = [];

    @ViewChild('searchInput') searchInput!: ElementRef;

    constructor(
        private apiService: ApiService,
        private router: Router
    ) { }

    ngOnInit() {
        // Pre-load patients for instant searching
        this.apiService.getPatients().subscribe({
            next: (data) => this.patients = data || [],
            error: () => { }
        });
    }

    // Listen for Cmd+K (Mac) or Ctrl+K (Windows)
    @HostListener('window:keydown', ['$event'])
    handleKeyboardEvent(event: KeyboardEvent) {
        if ((event.metaKey || event.ctrlKey) && event.key === 'k') {
            event.preventDefault();
            this.togglePalette();
        }
        if (event.key === 'Escape' && this.isOpen) {
            this.closePalette();
        }
    }

    togglePalette() {
        this.isOpen = !this.isOpen;
        if (this.isOpen) {
            setTimeout(() => this.searchInput.nativeElement.focus(), 50);
            // Refresh patient list when opened to get latest
            this.apiService.getPatients().subscribe(data => this.patients = data || []);
            this.searchTerm = '';
            this.filteredResults = [];
        }
    }

    closePalette() {
        this.isOpen = false;
        this.searchTerm = '';
    }

    onSearch() {
        if (!this.searchTerm.trim()) {
            this.filteredResults = [];
            return;
        }
        const term = this.searchTerm.toLowerCase();
        this.filteredResults = this.patients.filter(p =>
            p.name.toLowerCase().includes(term) ||
            p.phone.includes(term)
        ).slice(0, 5); // Limit to top 5 results for speed
    }

    goToPatient(patient: Patient) {
        this.closePalette();
        // In a real app we might go to a patient profile, but for now we'll pre-fill the billing page or go to admin
        this.router.navigate(['/admin'], { queryParams: { tab: 'patients', search: patient.id } });
    }

    // Close when clicking outside
    onBackdropClick(event: MouseEvent) {
        if ((event.target as HTMLElement).classList.contains('search-backdrop')) {
            this.closePalette();
        }
    }
}
