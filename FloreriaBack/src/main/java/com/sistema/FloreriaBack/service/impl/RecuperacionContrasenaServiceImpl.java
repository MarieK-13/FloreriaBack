package com.sistema.FloreriaBack.service.impl;

import com.sistema.FloreriaBack.dto.request.RestablecerContrasenaRequestDTO;
import com.sistema.FloreriaBack.exception.BusinessRuleException;
import com.sistema.FloreriaBack.model.CodigoRecuperacion;
import com.sistema.FloreriaBack.model.Usuario;
import com.sistema.FloreriaBack.repository.CodigoRecuperacionRepository;
import com.sistema.FloreriaBack.repository.UsuarioRepository;
import com.sistema.FloreriaBack.service.CorreoService;
import com.sistema.FloreriaBack.service.RecuperacionContrasenaService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.LocalDateTime;

import static com.sistema.FloreriaBack.util.DatosPersonales.normalizarEmail;

@Service
public class RecuperacionContrasenaServiceImpl implements RecuperacionContrasenaService {

    static final String CODIGO_INVALIDO = "El código no es válido o ya venció. Solicite uno nuevo.";
    private static final int MINUTOS_VIGENCIA = 15;
    private static final int SEGUNDOS_ENTRE_SOLICITUDES = 60;
    private static final int INTENTOS_MAXIMOS = 5;

    private final UsuarioRepository usuarioRepository;
    private final CodigoRecuperacionRepository codigoRepository;
    private final PasswordEncoder passwordEncoder;
    private final CorreoService correoService;
    private final SecureRandom random = new SecureRandom();

    public RecuperacionContrasenaServiceImpl(UsuarioRepository usuarioRepository,
                                             CodigoRecuperacionRepository codigoRepository,
                                             PasswordEncoder passwordEncoder,
                                             CorreoService correoService) {
        this.usuarioRepository = usuarioRepository;
        this.codigoRepository = codigoRepository;
        this.passwordEncoder = passwordEncoder;
        this.correoService = correoService;
    }

    // Responde igual exista o no el correo, para no revelar qué cuentas están registradas
    @Override
    @Transactional
    public void solicitarCodigo(String email) {
        usuarioRepository.findByEmailIgnoreCase(normalizarEmail(email))
                .filter(Usuario::isActivo)
                .ifPresent(this::generarYEnviar);
    }

    @Override
    @Transactional(noRollbackFor = BusinessRuleException.class)
    public void restablecer(RestablecerContrasenaRequestDTO dto) {
        if (!dto.getNuevaContrasena().equals(dto.getConfirmacion())) {
            throw new BusinessRuleException("La confirmación no coincide con la nueva contraseña");
        }
        Usuario usuario = usuarioRepository.findByEmailIgnoreCase(normalizarEmail(dto.getEmail()))
                .filter(Usuario::isActivo)
                .orElseThrow(() -> new BusinessRuleException(CODIGO_INVALIDO));
        CodigoRecuperacion codigo = codigoRepository.findFirstByUsuarioIdAndUsadoFalseOrderByCreadoEnDesc(usuario.getId())
                .filter(c -> c.getExpiraEn().isAfter(LocalDateTime.now()) && c.getIntentos() < INTENTOS_MAXIMOS)
                .orElseThrow(() -> new BusinessRuleException(CODIGO_INVALIDO));

        if (!passwordEncoder.matches(dto.getCodigo(), codigo.getCodigoHash())) {
            codigo.setIntentos(codigo.getIntentos() + 1);
            codigoRepository.save(codigo);
            throw new BusinessRuleException(CODIGO_INVALIDO);
        }

        codigo.setUsado(true);
        codigoRepository.save(codigo);
        usuario.setContrasena(passwordEncoder.encode(dto.getNuevaContrasena()));
        usuarioRepository.save(usuario);
    }

    private void generarYEnviar(Usuario usuario) {
        boolean solicitudReciente = codigoRepository.findFirstByUsuarioIdAndUsadoFalseOrderByCreadoEnDesc(usuario.getId())
                .map(c -> c.getCreadoEn().isAfter(LocalDateTime.now().minusSeconds(SEGUNDOS_ENTRE_SOLICITUDES)))
                .orElse(false);
        if (solicitudReciente) {
            return;
        }

        codigoRepository.invalidarPendientes(usuario.getId());
        String codigo = String.format("%06d", random.nextInt(1_000_000));
        LocalDateTime ahora = LocalDateTime.now();
        codigoRepository.save(CodigoRecuperacion.builder()
                .usuarioId(usuario.getId())
                .codigoHash(passwordEncoder.encode(codigo))
                .creadoEn(ahora)
                .expiraEn(ahora.plusMinutes(MINUTOS_VIGENCIA))
                .build());

        correoService.enviar(usuario.getEmail(), "Código para restablecer tu contraseña — FloriaSmart",
                "Hola " + usuario.getNombre() + ",\n\nTu código es: " + codigo
                        + "\nVence en " + MINUTOS_VIGENCIA + " minutos.\n\nSi no lo pediste, ignora este mensaje.");
    }
}
