import type { Role } from "./Role";

// confirmPassword is only used for validation in the form, it is not sent to the API
export interface RegisterCredentials {
  name: string;
  email: string;
  role: Role;
  password: string;
  phone: string;
  confirmPassword: string;
}
