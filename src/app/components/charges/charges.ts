
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../services/api';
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

    constructor(private apiService: ApiService) { }

    ngOnInit(): void {
        this.loadCharges();
    }

    loadCharges() {
        this.apiService.getAllChargesLists().subscribe(data => {
            this.charges = data;
        });
    }

    addCharge() {
        if (this.newCharge.itemName && this.newCharge.value >= 0) {
            this.apiService.addChargesList(this.newCharge).subscribe(savedCharge => {
                this.charges.push(savedCharge);
                this.newCharge = { itemName: '', value: 0 };
            });
        }
    }

    editCharge(charge: ChargesList) {
        this.editingCharge = { ...charge };
    }

    updateCharge() {
        if (this.editingCharge && this.editingCharge.id) {
            this.apiService.updateChargesList(this.editingCharge.id, this.editingCharge).subscribe(updatedCharge => {
                const index = this.charges.findIndex(c => c.id === updatedCharge.id);
                if (index !== -1) {
                    this.charges[index] = updatedCharge;
                }
                this.editingCharge = null;
            });
        }
    }

    cancelEdit() {
        this.editingCharge = null;
    }

    deleteCharge(id: number) {
        if (confirm('Are you sure you want to delete this item?')) {
            this.apiService.deleteChargesList(id).subscribe(() => {
                this.charges = this.charges.filter(c => c.id !== id);
            });
        }
    }
}
