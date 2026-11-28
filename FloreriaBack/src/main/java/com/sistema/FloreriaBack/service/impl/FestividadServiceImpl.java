package com.sistema.FloreriaBack.service.impl;

import com.sistema.FloreriaBack.dto.request.FestividadRequestDTO;
import com.sistema.FloreriaBack.dto.response.FestividadResponseDTO;
import com.sistema.FloreriaBack.exception.BusinessRuleException;
import com.sistema.FloreriaBack.exception.ResourceNotFoundException;
import com.sistema.FloreriaBack.model.Festividad;
import com.sistema.FloreriaBack.repository.FestividadRepository;
import com.sistema.FloreriaBack.service.FestividadService;
import com.sistema.FloreriaBack.util.DatosPersonales;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.DateTimeException;
import java.time.LocalDate;
import java.time.MonthDay;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.UUID;

@Service
public class FestividadServiceImpl implements FestividadService {

    private static final int LIMITE_MAXIMO = 12;

    private final FestividadRepository repository;

    public FestividadServiceImpl(FestividadRepository repository) {
        this.repository = repository;
    }

    @Override
    @Transactional(readOnly = true)
    public List<FestividadResponseDTO> listar() {
        LocalDate hoy = LocalDate.now();
        return repository.findAllByOrderByMesInicioAscDiaInicioAsc().stream()
                .map(f -> toResponseDTO(f, hoy))
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<FestividadResponseDTO> proximas(int limite) {
        LocalDate hoy = LocalDate.now();
        int cantidad = Math.max(1, Math.min(limite, LIMITE_MAXIMO));
        return repository.findByActivaTrue().stream()
                .map(f -> toResponseDTO(f, hoy))
                .sorted(Comparator.comparing((FestividadResponseDTO f) -> f.enCurso() ? hoy : f.proximaFechaInicio()))
                .limit(cantidad)
                .toList();
    }

    @Override
    @Transactional
    public FestividadResponseDTO crear(FestividadRequestDTO dto) {
        validar(dto);
        if (repository.existsByNombreIgnoreCase(dto.getNombre().trim())) {
            throw new BusinessRuleException("Ya existe una festividad con ese nombre");
        }
        Festividad festividad = new Festividad();
        copiar(festividad, dto);
        return toResponseDTO(repository.save(festividad), LocalDate.now());
    }

    @Override
    @Transactional
    public FestividadResponseDTO actualizar(UUID id, FestividadRequestDTO dto) {
        Festividad festividad = repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Festividad no encontrada: " + id));
        validar(dto);
        if (repository.existsByNombreIgnoreCaseAndIdNot(dto.getNombre().trim(), id)) {
            throw new BusinessRuleException("Ya existe una festividad con ese nombre");
        }
        copiar(festividad, dto);
        return toResponseDTO(repository.save(festividad), LocalDate.now());
    }

    @Override
    @Transactional
    public void eliminar(UUID id) {
        if (!repository.existsById(id)) {
            throw new ResourceNotFoundException("Festividad no encontrada: " + id);
        }
        repository.deleteById(id);
    }

    private void validar(FestividadRequestDTO dto) {
        try {
            MonthDay.of(dto.getMesInicio(), dto.getDiaInicio());
            MonthDay.of(dto.getMesFin(), dto.getDiaFin());
        } catch (DateTimeException ex) {
            throw new BusinessRuleException("La fecha indicada no existe en el calendario");
        }
    }

    private void copiar(Festividad f, FestividadRequestDTO dto) {
        f.setNombre(dto.getNombre().trim());
        f.setOcasion(DatosPersonales.textoOpcional(dto.getOcasion()));
        f.setDescripcion(DatosPersonales.textoOpcional(dto.getDescripcion()));
        f.setMesInicio(dto.getMesInicio());
        f.setDiaInicio(dto.getDiaInicio());
        f.setMesFin(dto.getMesFin());
        f.setDiaFin(dto.getDiaFin());
        f.setImagenUrl(DatosPersonales.textoOpcional(dto.getImagenUrl()));
        if (dto.getActiva() != null) {
            f.setActiva(dto.getActiva());
        }
        f.getItems().clear();
        if (dto.getItems() != null) {
            dto.getItems().stream().map(String::trim).forEach(f.getItems()::add);
        }
    }

    private FestividadResponseDTO toResponseDTO(Festividad f, LocalDate hoy) {
        MonthDay inicio = MonthDay.of(f.getMesInicio(), f.getDiaInicio());
        MonthDay fin = MonthDay.of(f.getMesFin(), f.getDiaFin());
        boolean cruzaAnio = fin.isBefore(inicio);

        LocalDate proximoInicio = null;
        LocalDate proximoFin = null;
        for (int anio = hoy.getYear() - 1; anio <= hoy.getYear() + 1; anio++) {
            LocalDate candidatoFin = fin.atYear(cruzaAnio ? anio + 1 : anio);
            if (!candidatoFin.isBefore(hoy)) {
                proximoInicio = inicio.atYear(anio);
                proximoFin = candidatoFin;
                break;
            }
        }

        boolean enCurso = !hoy.isBefore(proximoInicio) && !hoy.isAfter(proximoFin);
        long diasRestantes = enCurso ? 0 : ChronoUnit.DAYS.between(hoy, proximoInicio);

        return new FestividadResponseDTO(f.getId(), f.getNombre(), f.getOcasion(), f.getDescripcion(),
                f.getMesInicio(), f.getDiaInicio(), f.getMesFin(), f.getDiaFin(), f.getImagenUrl(),
                Boolean.TRUE.equals(f.getActiva()), new ArrayList<>(f.getItems()),
                proximoInicio, proximoFin, diasRestantes, enCurso);
    }
}
