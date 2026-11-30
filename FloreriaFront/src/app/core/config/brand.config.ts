export const BRAND_CONFIG = {
  name: 'FloriaSmart',
  logoDesktop: '/images/logoPc.png',
  logoMobile: '/images/logoCelular.png',
  logoAlt: 'Logo de FloriaSmart',
  store: {
    nombre: 'Sede Principal Ica',
    direccion: 'Av. San Martín 420, Ica',
    horario: 'Lunes a sábado · 9:00 a 19:30',
    apertura: '09:00',
    cierre: '19:30',
    diasAbiertos: [1, 2, 3, 4, 5, 6],
  },
  pagos: {
    titular: 'FloriaSmart E.I.R.L.',
    yape: '987 654 321',
    plin: '987 654 321',
    minutosParaPagar: 120,
    diasParaRecoger: 1,
  },
  asesor: {
    nombre: 'Asesora FloriaSmart',
    whatsapp: '51956123456',
  },
} as const;

export function enlaceWhatsapp(mensaje: string): string {
  return `https://wa.me/${BRAND_CONFIG.asesor.whatsapp}?text=${encodeURIComponent(mensaje)}`;
}
