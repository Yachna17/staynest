import type { Role } from "./Role";

// Logged-in user (the API never sends the password back)
export interface User {
  id: number;
  name: string;
  email: string;
  phone?: string | null;
  role: Role;
}
