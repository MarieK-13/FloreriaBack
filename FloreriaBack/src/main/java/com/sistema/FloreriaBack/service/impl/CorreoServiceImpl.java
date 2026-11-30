package com.sistema.FloreriaBack.service.impl;

import com.sistema.FloreriaBack.service.CorreoService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.util.Base64;

@Service
public class CorreoServiceImpl implements CorreoService {

    private static final Logger log = LoggerFactory.getLogger(CorreoServiceImpl.class);
    private static final String MAILJET_API_URL = "https://api.mailjet.com/v3.1/send";

    private final String apiKey;
    private final String secretKey;
    private final String remitente;
    private final RestTemplate restTemplate = new RestTemplate();

    public CorreoServiceImpl(
            @Value("${spring.mail.username:}") String apiKey,
            @Value("${spring.mail.password:}") String secretKey,
            @Value("${app.mail.from:no-reply@floriasmart.pe}") String remitente) {
        this.apiKey    = apiKey;
        this.secretKey = secretKey;
        this.remitente = remitente;
    }

    @Override
    public void enviar(String destinatario, String asunto, String cuerpo) {
        if (apiKey.isBlank() || secretKey.isBlank()) {
            log.warn("Correo no configurado. Mensaje para {} — {}: {}", destinatario, asunto, cuerpo);
            return;
        }

        String credenciales = Base64.getEncoder()
                .encodeToString((apiKey + ":" + secretKey).getBytes());

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.set("Authorization", "Basic " + credenciales);

        String body = """
                {
                  "Messages": [{
                    "From": { "Email": "%s", "Name": "FloriaSmart" },
                    "To":   [{ "Email": "%s" }],
                    "Subject": "%s",
                    "TextPart": "%s"
                  }]
                }
                """.formatted(
                remitente,
                destinatario,
                asunto.replace("\"", "\\\""),
                cuerpo.replace("\"", "\\\"").replace("\n", "\\n")
        );

        try {
            restTemplate.postForObject(MAILJET_API_URL,
                    new HttpEntity<>(body, headers), String.class);
            log.info("Correo enviado a {}", destinatario);
        } catch (Exception ex) {
            log.error("No se pudo enviar el correo a {}", destinatario, ex);
        }
    }
}
