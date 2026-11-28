package com.sistema.FloreriaBack.service.impl;

import com.sistema.FloreriaBack.service.CorreoService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
public class CorreoServiceImpl implements CorreoService {

    private static final Logger log = LoggerFactory.getLogger(CorreoServiceImpl.class);

    private final ObjectProvider<JavaMailSender> mailSender;
    private final String remitente;

    public CorreoServiceImpl(ObjectProvider<JavaMailSender> mailSender,
                             @Value("${app.mail.from:no-reply@floriasmart.pe}") String remitente) {
        this.mailSender = mailSender;
        this.remitente = remitente;
    }

    @Override
    public void enviar(String destinatario, String asunto, String cuerpo) {
        JavaMailSender sender = mailSender.getIfAvailable();
        if (sender == null) {
            log.warn("Correo no configurado. Mensaje para {} — {}: {}", destinatario, asunto, cuerpo);
            return;
        }
        SimpleMailMessage mensaje = new SimpleMailMessage();
        mensaje.setFrom(remitente);
        mensaje.setTo(destinatario);
        mensaje.setSubject(asunto);
        mensaje.setText(cuerpo);
        try {
            sender.send(mensaje);
        } catch (MailException ex) {
            log.error("No se pudo enviar el correo a {}", destinatario, ex);
        }
    }
}
