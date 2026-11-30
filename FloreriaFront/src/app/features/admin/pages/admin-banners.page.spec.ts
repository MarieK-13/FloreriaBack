import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { API_BASE_URL } from '../../../core/api/api.config';
import { AdminBannersPage } from './admin-banners.page';

const BANNERS = [
  { id: 'b1', titulo: 'Rosas de mayo', subtitulo: null, imagenUrl: 'https://res.cloudinary.com/x/1.jpg', enlace: '/catalogo', orden: 1, activo: true },
  { id: 'b2', titulo: 'Girasoles', subtitulo: 'Para alegrar', imagenUrl: 'https://res.cloudinary.com/x/2.jpg', enlace: null, orden: 2, activo: false },
];

describe('AdminBannersPage', () => {
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AdminBannersPage],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  async function montar() {
    const fixture = TestBed.createComponent(AdminBannersPage);
    fixture.detectChanges();
    http.expectOne(`${API_BASE_URL}/banners`).flush(BANNERS);
    await fixture.whenStable();
    fixture.detectChanges();
    return fixture;
  }

  it('lista todos los banners e indica cuántos se ven en la portada', async () => {
    const fixture = await montar();
    expect(fixture.nativeElement.querySelectorAll('.banner').length).toBe(2);
    expect(fixture.nativeElement.textContent).toContain('1 de 2 se muestran');
    expect(fixture.nativeElement.querySelector('.banner--oculto').textContent).toContain('Girasoles');
  });

  it('activa un banner oculto enviando el resto de sus datos', async () => {
    const fixture = await montar();
    const interruptor = fixture.nativeElement.querySelectorAll('.banner .fs-switch input')[1] as HTMLInputElement;
    interruptor.click();

    const peticion = http.expectOne(`${API_BASE_URL}/banners/b2`);
    expect(peticion.request.method).toBe('PUT');
    expect(peticion.request.body).toEqual({
      titulo: 'Girasoles',
      subtitulo: 'Para alegrar',
      imagenUrl: 'https://res.cloudinary.com/x/2.jpg',
      enlace: null,
      orden: 2,
      activo: true,
    });
    peticion.flush({ ...BANNERS[1], activo: true });
    http.expectOne(`${API_BASE_URL}/banners`).flush(BANNERS);
  });

  it('no crea un banner sin foto', async () => {
    const fixture = await montar();
    (fixture.nativeElement.querySelector('.fs-head .fs-btn') as HTMLButtonElement).click();
    fixture.detectChanges();
    const titulo = document.querySelector('#form-banner input[formcontrolname="titulo"]') as HTMLInputElement;
    titulo.value = 'Nuevo';
    titulo.dispatchEvent(new Event('input'));
    (document.querySelector('form#form-banner') as HTMLFormElement).dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    http.expectNone(`${API_BASE_URL}/banners`);
    expect(document.body.textContent).toContain('Sube una foto para el banner.');
  });
});
