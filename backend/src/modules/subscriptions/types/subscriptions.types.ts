export interface ISubscriptions {
  id?: string;
  name?: string;
  title?: string;
  description?: string;
  userId?: string;
  trainerId?: string;
  adminId?: string;
  status?: string;
  metadata?: Record<string, any>;
  createdAt?: Date;
  updatedAt?: Date;
}
