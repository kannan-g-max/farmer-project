package com.farmeragri.dto;

public record ReviewChecklist(boolean nameMatches, boolean documentValid,
                              boolean licenceNotExpired, boolean vehicleNumberMatches) {
}