package com.propshare.backend.dto;

import com.propshare.backend.entity.DocumentType;

import java.time.LocalDateTime;

public record AssetDocumentResponse(
        Long id,
        String originalFileName,
        DocumentType documentType,
        String contentType,
        Long fileSize,
        String fileUrl,
        LocalDateTime uploadedAt
) {}