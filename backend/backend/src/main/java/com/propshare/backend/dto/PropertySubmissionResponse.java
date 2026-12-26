package com.propshare.backend.dto;

import com.propshare.backend.entity.ApprovalStatus;
import com.propshare.backend.entity.ListingStatus;

import java.time.LocalDateTime;
import java.util.List;

public record PropertySubmissionResponse(
        Long id,
        String category,
        String title,
        String subtitle,
        Double totalValue,
        Integer totalTokens,
        Integer availableTokens,
        Double proposedPricePerToken,
        Double yield,
        String lockupPeriod,
        String description,
        String image,
        String issuer,
        Long submittedByUserId,
        ApprovalStatus approvalStatus,
        ListingStatus listingStatus,
        LocalDateTime submittedAt,
        LocalDateTime reviewedAt,
        String rejectionReason,
        List<AssetDocumentResponse> documents
) {}