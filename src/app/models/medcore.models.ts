export interface Hospital {
  id?: number;
  name: string;
  address: string;
  phone: string;
}

export interface Doctor {
  id?: number;
  name: string;
  specialization: string;
  consultationFee: number;
  isActive?: boolean;
}

export interface Patient {
  id?: number;
  name: string;
  age: number;
  gender: string;
  address: string;
  phone: string;
  registeredDate?: string;
}

export interface ChargesList {
  id?: number;
  itemName: string;
  value: number;
}

export interface BillItem {
  id?: number;
  itemName: string;
  cost: number;
}

export interface Bill {
  id?: number;
  patientId: number;
  doctorId: number;
  totalAmount: number;
  billItems: BillItem[];
  pdfPath?: string;
  createdDate?: string;
}
