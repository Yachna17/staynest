import type { User } from "./User";

// Response of /login and /register
export interface AuthResponse {
  accessToken: string; // JWT sent in the Authorization header
  user: User;
}
