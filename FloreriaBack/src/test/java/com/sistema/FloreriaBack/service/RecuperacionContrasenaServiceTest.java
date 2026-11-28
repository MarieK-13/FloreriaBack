package com.sistema.FloreriaBack.service;

import com.sistema.FloreriaBack.dto.request.RestablecerContrasenaRequestDTO;
import com.sistema.FloreriaBack.exception.BusinessRuleException;
import com.sistema.FloreriaBack.model.CodigoRecuperacion;
import com.sistema.FloreriaBack.model.Usuario;
import com.sistema.FloreriaBack.repository.CodigoRecuperacionRepository;
import com.sistema.FloreriaBack.repository.UsuarioRepository;
import com.sistema.FloreriaBack.service.impl.RecuperacionContrasenaServiceImpl;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.LocalDateTime;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class RecuperacionContrasenaServiceTest {

    @Mock private UsuarioRepository usuarioRepository;
    @Mock private CodigoRecuperacionRepository codigoRepository;
    @Mock private CorreoService correoService;

    private final PasswordEncoder encoder = new BCryptPasswordEncoder(4);
    private RecuperacionContrasenaServiceImpl service;
    private Usuario usuario;

    @BeforeEach
    void setUp() {
        service = new RecuperacionContrasenaServiceImpl(usuarioRepository, codigoRepository, encoder, correoService);
        usuario = Usuario.builder().id(UUID.randomUUID()).nombre("Ana").email("ana@correo.com")
                .contrasena(encoder.encode("vieja1")).activo(true).build();
    }

    @Test
    @DisplayName("Solicitar con un correo inexistente no revela nada ni envía correo")
    void solicitar_CorreoInexistente_NoEnvia() {
        when(usuarioRepository.findByEmailIgnoreCase("nadie@correo.com")).thenReturn(Optional.empty());

        service.solicitarCodigo("nadie@correo.com");

        verifyNoInteractions(correoService);
    }

    @Test
    @DisplayName("Solicitar genera un código y lo envía por correo")
    void solicitar_Exitoso_EnviaCorreo() {
        when(usuarioRepository.findByEmailIgnoreCase("ana@correo.com")).thenReturn(Optional.of(usuario));
        when(codigoRepository.findFirstByUsuarioIdAndUsadoFalseOrderByCreadoEnDesc(usuario.getId())).thenReturn(Optional.empty());

        service.solicitarCodigo(" Ana@Correo.com ");

        verify(codigoRepository).save(any(CodigoRecuperacion.class));
        verify(correoService).enviar(eq("ana@correo.com"), anyString(), anyString());
    }

    @Test
    @DisplayName("Restablecer con código correcto cambia la contraseña y marca el código como usado")
    void restablecer_CodigoCorrecto() {
        CodigoRecuperacion codigo = CodigoRecuperacion.builder().usuarioId(usuario.getId())
                .codigoHash(encoder.encode("123456")).creadoEn(LocalDateTime.now())
                .expiraEn(LocalDateTime.now().plusMinutes(10)).build();
        when(usuarioRepository.findByEmailIgnoreCase("ana@correo.com")).thenReturn(Optional.of(usuario));
        when(codigoRepository.findFirstByUsuarioIdAndUsadoFalseOrderByCreadoEnDesc(usuario.getId())).thenReturn(Optional.of(codigo));

        service.restablecer(new RestablecerContrasenaRequestDTO("ana@correo.com", "123456", "nueva12", "nueva12"));

        assertTrue(codigo.isUsado());
        assertTrue(encoder.matches("nueva12", usuario.getContrasena()));
    }

    @Test
    @DisplayName("Restablecer con código incorrecto suma un intento y no cambia la contraseña")
    void restablecer_CodigoIncorrecto() {
        CodigoRecuperacion codigo = CodigoRecuperacion.builder().usuarioId(usuario.getId())
                .codigoHash(encoder.encode("123456")).creadoEn(LocalDateTime.now())
                .expiraEn(LocalDateTime.now().plusMinutes(10)).build();
        when(usuarioRepository.findByEmailIgnoreCase("ana@correo.com")).thenReturn(Optional.of(usuario));
        when(codigoRepository.findFirstByUsuarioIdAndUsadoFalseOrderByCreadoEnDesc(usuario.getId())).thenReturn(Optional.of(codigo));

        assertThrows(BusinessRuleException.class, () -> service.restablecer(
                new RestablecerContrasenaRequestDTO("ana@correo.com", "000000", "nueva12", "nueva12")));

        assertEquals(1, codigo.getIntentos());
        assertTrue(encoder.matches("vieja1", usuario.getContrasena()));
    }
}
