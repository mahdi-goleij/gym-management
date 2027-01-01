export type UserRole = "manager" | "trainer" | "athlete";

export interface User {
  id: string;
  fullName: string;
  phone: string;
  role: UserRole;
  avatarColor?: string;
  trainerId?: string;
  memberId?: string;
  phoneVerifiedAt?: string;
  createdAt: string;
}

export interface StoredUser extends User {
  passwordHash: string;
}

export interface SessionPayload {
  sid: string;
  userId: string;
  role: UserRole;
  phone: string;
  fullName: string;
  trainerId?: string;
  memberId?: string;
  exp: number;
}
