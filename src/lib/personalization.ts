export interface LogoModel {
  src: string;
  name: string;
  mime: string;
  /** natural width / height */
  ratio: number;
  /** fraction of the logo-box width */
  scale: number;
  /** -1..1 offset within the free horizontal space of the logo box */
  ox: number;
  /** -1..1 offset within the free vertical space of the logo box */
  oy: number;
}

export const ACCEPTED_LOGO_TYPES =
  "image/png,image/svg+xml,image/jpeg,image/webp,.png,.svg,.jpg,.jpeg,.webp";
