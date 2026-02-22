
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../services/api';
import { NotificationService } from '../../services/notification.service';
import { ChargesList } from '../../models/medcore.models';
import { RouterModule } from '@angular/router';

@Component({
    selector: 'app-charges-master',
    standalone: true,
    imports: [CommonModule, FormsModule, RouterModule],
    templateUrl: './charges.html',
    styles: [``]
})
export class ChargesMasterComponent implements OnInit {
    charges: ChargesList[] = [];
    newCharge: ChargesList = { itemName: '', value: 0 };
    editingCharge: ChargesList | null = null;

    // Inline delete confirmation
    confirmDeleteId?: number;

    constructor(
        private apiService: ApiService,
        private notify: NotificationService
    ) { }

    ngOnInit(): void {
        this.loadCharges();
    }

    loadCharges() {
        this.apiService.getAllChargesLists().subscribe({
            next: (data) => this.charges = data,
            error: () => this.notify.error('Failed to load charges')
        });
    }

    addCharge() {
        if (this.newCharge.itemName && this.newCharge.value >= 0) {
            this.apiService.addChargesList(this.newCharge).subscribe({
                next: (savedCharge) => {
                    this.charges.push(savedCharge);
                    this.newCharge = { itemName: '', value: 0 };
                    this.notify.success('Charge item added');
                },
                error: () => this.notify.error('Failed to add charge')
            });
        }
    }

    editCharge(charge: ChargesList) {
        this.editingCharge = { ...charge };
    }

    updateCharge() {
        if (this.editingCharge && this.editingCharge.id) {
            this.apiService.updateChargesList(this.editingCharge.id, this.editingCharge).subscribe({
                next: (updatedCharge) => {
                    const index = this.charges.findIndex(c => c.id === updatedCharge.id);
                    if (index !== -1) {
                        this.charges[index] = updatedCharge;
                    }
                    this.editingCharge = null;
                    this.notify.success('Charge item updated');
                },
                error: () => this.notify.error('Failed to update charge')
            });
        }
    }

    cancelEdit() {
        this.editingCharge = null;
    }

    confirmDelete(id: number) {
        this.confirmDeleteId = id;
    }

    cancelDelete() {
        this.confirmDeleteId = undefined;
    }

    deleteCharge(id: number) {
        this.apiService.deleteChargesList(id).subscribe({
            next: () => {
                this.charges = this.charges.filter(c => c.id !== id);
                this.confirmDeleteId = undefined;
                this.notify.success('Charge item deleted');
            },
            error: () => this.notify.error('Failed to delete charge')
        });
    }
}
