package com.farmeragri.dto;

public record DocumentResponse(Long id, String documentType, String originalName, String contentType, String downloadUrl) {
}