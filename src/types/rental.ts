export interface CarItem {
  id: string;
  slug: string;
  name: string;
  brand: string;
  category: string;
  pricePerDay: number;
  transmission: string;
  seats: number;
  fuelType: string;
  year: number;
  plateNumber: string | null;
  imageUrl: string;
  description: string;
  features: string[];
  isAvailable: boolean;
}

export interface SettingItem {
  businessName: string;
  whatsappNumber: string;
  bankName: string;
  bankAccountNumber: string;
  bankAccountHolder: string;
  address: string;
  driverFeePerDay: number;
}
