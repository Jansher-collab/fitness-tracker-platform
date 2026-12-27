export interface UserProfile {
  id: string;
  userId: string;
  dateOfBirth?: string;
  gender?: 'male' | 'female' | 'other';
  height?: number; // cm
  weight?: number; // kg
  targetWeight?: number;
  fitnessLevel?: 'beginner' | 'intermediate' | 'advanced';
  activityLevel?: 'sedentary' | 'lightly_active' | 'moderately_active' | 'very_active';
  dietaryPreference?: string;
}
