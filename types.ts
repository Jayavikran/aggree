
export interface PersonDetails {
  name: string;
  address: string;
  phone: string;
  email?: string;
  idNumber: string;
}

export interface CarDetails {
  brandModel: string;
  variant: string;
  regNumber: string;
  engineNumber: string;
  chassisNumber: string;
  year: string;
  kmDriven: string;
  fuelType: 'Petrol' | 'Diesel' | 'Electric' | 'CNG' | 'Hybrid';
  transmission: 'Manual' | 'Automatic';
  color: string;
}

export interface AgreementDetails {
  sellingPrice: number;
  advancePaid: number;
  balanceAmount: number;
  paymentMode: 'Cash' | 'Bank Transfer' | 'GPay' | 'Cheque' | 'Other';
  agreementDate: string;
  deliveryDate: string;
}

export interface DocumentUploads {
  carPhotos: string[];
  rcBook: string | null;
  insurance: string | null;
  gpayScreenshot: string | null;
  sellerId: string | null;
  buyerId: string | null;
}

export interface FullAgreementData {
  seller: PersonDetails;
  buyer: PersonDetails;
  car: CarDetails;
  agreement: AgreementDetails;
  docs: DocumentUploads;
}

export enum FormStep {
  Parties = 0,
  Car = 1,
  Agreement = 2,
  Uploads = 3,
  Preview = 4
}
