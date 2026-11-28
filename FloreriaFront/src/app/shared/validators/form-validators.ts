import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

// Mismo formato que valida el backend: 9 dígitos que empiezan en 9, con o sin +51
export const PERU_MOBILE = /^(\+?51)?[\s-]*9([\s-]*\d){8}$/;

export const notBlank: ValidatorFn = (control: AbstractControl): ValidationErrors | null =>
  typeof control.value === 'string' && control.value.length > 0 && control.value.trim() === ''
    ? { blank: true }
    : null;

export function fieldsMatch(field: string, confirmation: string): ValidatorFn {
  return (group: AbstractControl): ValidationErrors | null => {
    const value = group.get(field)?.value;
    const repeated = group.get(confirmation)?.value;
    return value && repeated && value !== repeated ? { passwordMismatch: true } : null;
  };
}

// +51987654321 -> "+51 987 654 321"
export function formatPeruMobile(phone: string | null | undefined): string {
  if (!phone) {
    return '';
  }
  const digits = phone.replace(/\D/g, '').replace(/^51(?=9\d{8}$)/, '');
  return digits.length === 9
    ? `+51 ${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6)}`
    : phone;
}
