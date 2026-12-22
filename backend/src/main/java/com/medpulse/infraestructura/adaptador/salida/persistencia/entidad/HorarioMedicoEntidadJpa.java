package com.medpulse.infraestructura.adaptador.salida.persistencia.entidad;

import jakarta.persistence.*;
import java.time.LocalTime;
import java.util.UUID;

@Entity
@Table(name = "horarios_medicos")
public class HorarioMedicoEntidadJpa {
    @Id
    private UUID id;

    @Column(name = "medico_id", nullable = false)
    private UUID medicoId;

    @Column(name = "dia_semana", nullable = false)
    private int diaSemana; // 1 = Lunes ... 7 = Domingo

    @Column(name = "hora_inicio", nullable = false)
    private LocalTime horaInicio;

    @Column(name = "hora_fin", nullable = false)
    private LocalTime horaFin;

    public HorarioMedicoEntidadJpa() {}
    public UUID getId() {return id;}
    public void setId(UUID id) {this.id = id;}
    public UUID getMedicoId() {return medicoId;}
    public void setMedicoId(UUID medicoId) {this.medicoId = medicoId;}
    public int getDiaSemana() {return diaSemana;}
    public void setDiaSemana(int diaSemana) {this.diaSemana = diaSemana;}
    public LocalTime getHoraInicio() {return horaInicio;}
    public void setHoraInicio(LocalTime horaInicio) {this.horaInicio = horaInicio;}
    public LocalTime getHoraFin() {return horaFin;}
    public void setHoraFin(LocalTime horaFin) {this.horaFin = horaFin;}

}
