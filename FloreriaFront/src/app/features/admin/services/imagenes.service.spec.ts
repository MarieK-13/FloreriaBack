import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_BASE_URL } from '../../../core/api/api.config';
import { ImagenesService, validarImagen } from './imagenes.service';

describe('ImagenesService', () => {
  let service: ImagenesService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(ImagenesService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('pide la firma al backend y sube la foto a Cloudinary con esos datos', () => {
    let url = '';
    const archivo = new File(['x'], 'ramo.jpg', { type: 'image/jpeg' });
    service.subir(archivo).subscribe((u) => (url = u));

    http.expectOne(`${API_BASE_URL}/imagenes/firma`).flush({
      cloudName: 'demo',
      apiKey: '123',
      timestamp: 1700000000,
      folder: 'floriasmart/productos',
      allowedFormats: 'jpg,jpeg,png,webp',
      signature: 'abc',
    });
    const subida = http.expectOne('https://api.cloudinary.com/v1_1/demo/image/upload');
    const datos = subida.request.body as FormData;
    expect(datos.get('signature')).toBe('abc');
    expect(datos.get('folder')).toBe('floriasmart/productos');
    expect(datos.get('file')).toBe(archivo);
    subida.flush({ secure_url: 'https://res.cloudinary.com/demo/ramo.jpg' });

    expect(url).toBe('https://res.cloudinary.com/demo/ramo.jpg');
  });

  it('rechaza archivos que no son imagen o que pesan más de 5 MB', () => {
    expect(validarImagen(new File(['x'], 'a.pdf', { type: 'application/pdf' }))).toContain('JPG');
    expect(validarImagen(new File([new Uint8Array(6 * 1024 * 1024)], 'a.png', { type: 'image/png' }))).toContain('5 MB');
    expect(validarImagen(new File(['x'], 'a.webp', { type: 'image/webp' }))).toBeNull();
  });
});
