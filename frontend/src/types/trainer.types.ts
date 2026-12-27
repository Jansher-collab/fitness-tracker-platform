export interface TrainerProfile {
  id: string;
  userId: string;
  specialties: string[];
  certifications: {
    title: string;
    issuingOrganization: string;
    issueDate: string;
    documentUrl?: string;
    verified: boolean;
  }[];
  experienceYears: number;
  hourlyRate: number;
  bio: string;
  isVerified: boolean;
}
