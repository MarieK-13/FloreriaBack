package com.sistema.FloreriaBack.specification;

import com.sistema.FloreriaBack.dto.request.ProductoFiltroDTO;
import com.sistema.FloreriaBack.model.Color;
import com.sistema.FloreriaBack.model.Ocasion;
import com.sistema.FloreriaBack.model.Producto;
import com.sistema.FloreriaBack.model.enums.Tamano;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.jpa.domain.Specification;

import java.util.ArrayList;
import java.util.List;

public class ProductoSpecification {
    public static Specification<Producto> conFiltros(ProductoFiltroDTO filtro, Tamano tamanoEnum) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            if (query != null) {
                query.distinct(true);
            }

            if (filtro == null) {
                return cb.and(predicates.toArray(new Predicate[0]));
            }

            if (filtro.getNombre() != null && !filtro.getNombre().isBlank()) {
                predicates.add(cb.like(cb.lower(root.get("nombre")), "%" + filtro.getNombre().trim().toLowerCase() + "%"));
            }

            if (filtro.getCategoriaId() != null) {
                predicates.add(cb.equal(root.get("categoria").get("id"), filtro.getCategoriaId()));
            }

            if (filtro.getOcasion() != null && !filtro.getOcasion().isBlank()) {
                Join<Producto, Ocasion> ocasiones = root.join("ocasiones");
                predicates.add(cb.equal(cb.lower(ocasiones.get("nombre")), filtro.getOcasion().trim().toLowerCase()));
            }

            if (filtro.getColor() != null && !filtro.getColor().isBlank()) {
                Join<Producto, Color> color = root.join("color");
                predicates.add(cb.equal(cb.lower(color.get("nombre")), filtro.getColor().trim().toLowerCase()));
            }

            if (tamanoEnum != null) {
                predicates.add(cb.equal(root.get("tamano"), tamanoEnum));
            }

            if (filtro.getPrecioMax() != null) {
                predicates.add(cb.lessThanOrEqualTo(root.get("precio"), filtro.getPrecioMax()));
            }

            if (Boolean.TRUE.equals(filtro.getSoloDisponibles())) {
                predicates.add(cb.isTrue(root.get("disponible")));
                predicates.add(cb.greaterThan(root.get("stock"), 0));
            }

            if (filtro.getTipo() != null) {
                predicates.add(cb.equal(root.get("tipo"), filtro.getTipo()));
            }

            if (filtro.getDestacado() != null) {
                predicates.add(cb.equal(root.get("destacado"), filtro.getDestacado()));
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }
}