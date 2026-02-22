import { Injectable } from '@angular/core';
import { Subject } from 'rxjs';

export interface ToastMessage {
    id: number;
    type: 'success' | 'error' | 'info' | 'warning';
    message: string;
}

@Injectable({
    providedIn: 'root'
})
export class NotificationService {
    private counter = 0;
    private toastSubject = new Subject<ToastMessage>();
    private dismissSubject = new Subject<number>();

    toasts$ = this.toastSubject.asObservable();
    dismiss$ = this.dismissSubject.asObservable();

    success(message: string) {
        this.show('success', message);
    }

    error(message: string) {
        this.show('error', message);
    }

    info(message: string) {
        this.show('info', message);
    }

    warning(message: string) {
        this.show('warning', message);
    }

    dismiss(id: number) {
        this.dismissSubject.next(id);
    }

    private show(type: ToastMessage['type'], message: string) {
        const id = ++this.counter;
        this.toastSubject.next({ id, type, message });

        // Auto-dismiss after 4 seconds
        setTimeout(() => this.dismiss(id), 4000);
    }
}
