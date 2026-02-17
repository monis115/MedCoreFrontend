import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet, Router, NavigationEnd, NavigationStart, RouterModule } from '@angular/router';
import { filter } from 'rxjs/operators';
import { ApiService } from './services/api';

@Component({
  selector: 'app-root',
  imports: [CommonModule, RouterOutlet, RouterModule],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class AppComponent implements OnInit {
  title = 'MedCoreFrontend';
  hospitalName: string = '';
  hospitalAddress: string = '';
  showHeader: boolean = false;
  isLoading: boolean = true;
  isProcessing: boolean = false;

  constructor(private apiService: ApiService, private router: Router) { }

  ngOnInit() {
    // Show processing spinner on route changes
    this.router.events.pipe(
      filter(event => event instanceof NavigationStart)
    ).subscribe(() => {
      this.isProcessing = true;
    });

    this.router.events.pipe(
      filter(event => event instanceof NavigationEnd)
    ).subscribe((event: any) => {
      this.showHeader = event.url !== '/setup';
      // Small delay to let the page render before hiding spinner
      setTimeout(() => { this.isProcessing = false; }, 300);
    });

    this.checkSystemStatus();
  }

  checkSystemStatus() {
    this.apiService.getHospitalInfo().subscribe({
      next: (info) => {
        if (!info || !info.name) {
          this.router.navigate(['/setup']);
        } else {
          this.hospitalName = info.name;
          this.hospitalAddress = info.address || '';
          this.showHeader = true;
        }
        // Dismiss boot splash with slight delay for smooth feel
        setTimeout(() => { this.isLoading = false; }, 1200);
      },
      error: () => {
        this.router.navigate(['/setup']);
        setTimeout(() => { this.isLoading = false; }, 1200);
      }
    });
  }
}
