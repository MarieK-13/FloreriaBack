package com.sistema.FloreriaBack.service;

public interface CorreoService {
    void enviar(String destinatario, String asunto, String cuerpo);
}
