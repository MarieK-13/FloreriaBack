package com.sistema.FloreriaBack.controller;

import com.sistema.FloreriaBack.dto.request.CambioContrasenaRequestDTO;
import com.sistema.FloreriaBack.dto.request.CambioEmailRequestDTO;
import com.sistema.FloreriaBack.dto.request.EliminarCuentaRequestDTO;
import com.sistema.FloreriaBack.dto.request.LoginRequestDTO;
import com.sistema.FloreriaBack.dto.request.PerfilUpdateRequestDTO;
import com.sistema.FloreriaBack.dto.request.RecuperarContrasenaRequestDTO;
import com.sistema.FloreriaBack.dto.request.RegistroRequestDTO;
import com.sistema.FloreriaBack.dto.request.RestablecerContrasenaRequestDTO;
import com.sistema.FloreriaBack.dto.response.AuthResponseDTO;
import com.sistema.FloreriaBack.dto.response.UsuarioResponseDTO;
import com.sistema.FloreriaBack.security.UsuarioPrincipal;
import com.sistema.FloreriaBack.service.AuthService;
import com.sistema.FloreriaBack.service.CuentaService;
import com.sistema.FloreriaBack.service.RecuperacionContrasenaService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final AuthService authService;
    private final CuentaService cuentaService;
    private final RecuperacionContrasenaService recuperacionService;

    public AuthController(AuthService authService, CuentaService cuentaService,
                          RecuperacionContrasenaService recuperacionService) {
        this.authService = authService;
        this.cuentaService = cuentaService;
        this.recuperacionService = recuperacionService;
    }

    @PostMapping("/recuperar")
    public ResponseEntity<Void> solicitarCodigo(@Valid @RequestBody RecuperarContrasenaRequestDTO dto) {
        recuperacionService.solicitarCodigo(dto.getEmail());
        return ResponseEntity.accepted().build();
    }

    @PostMapping("/restablecer")
    public ResponseEntity<Void> restablecer(@Valid @RequestBody RestablecerContrasenaRequestDTO dto) {
        recuperacionService.restablecer(dto);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponseDTO> login(@Valid @RequestBody LoginRequestDTO dto) {
        return ResponseEntity.ok(authService.login(dto));
    }

    @PostMapping("/register")
    public ResponseEntity<AuthResponseDTO> registrar(@Valid @RequestBody RegistroRequestDTO dto) {
        return ResponseEntity.status(HttpStatus.CREATED).body(authService.registrar(dto));
    }

    @GetMapping("/me")
    public ResponseEntity<UsuarioResponseDTO> usuarioActual(@AuthenticationPrincipal UsuarioPrincipal usuario) {
        return ResponseEntity.ok(cuentaService.obtener(usuario.getId()));
    }

    @PutMapping("/me")
    public ResponseEntity<UsuarioResponseDTO> actualizarPerfil(@AuthenticationPrincipal UsuarioPrincipal usuario,
                                                               @Valid @RequestBody PerfilUpdateRequestDTO dto) {
        return ResponseEntity.ok(cuentaService.actualizarPerfil(usuario.getId(), dto));
    }

    @PutMapping("/me/contrasena")
    public ResponseEntity<Void> cambiarContrasena(@AuthenticationPrincipal UsuarioPrincipal usuario,
                                                  @Valid @RequestBody CambioContrasenaRequestDTO dto) {
        cuentaService.cambiarContrasena(usuario.getId(), dto);
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/me/email")
    public ResponseEntity<AuthResponseDTO> cambiarEmail(@AuthenticationPrincipal UsuarioPrincipal usuario,
                                                        @Valid @RequestBody CambioEmailRequestDTO dto) {
        return ResponseEntity.ok(cuentaService.cambiarEmail(usuario.getId(), dto));
    }

    @DeleteMapping("/me")
    public ResponseEntity<Void> eliminarCuenta(@AuthenticationPrincipal UsuarioPrincipal usuario,
                                               @Valid @RequestBody EliminarCuentaRequestDTO dto) {
        cuentaService.eliminarCuenta(usuario.getId(), dto);
        return ResponseEntity.noContent().build();
    }
}
