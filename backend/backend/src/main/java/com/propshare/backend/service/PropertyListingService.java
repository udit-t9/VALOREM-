package com.propshare.backend.service;

import com.propshare.backend.dto.AssetDocumentResponse;
import com.propshare.backend.dto.PropertySubmissionResponse;
import com.propshare.backend.entity.*;
import com.propshare.backend.repository.AssetDocumentRepository;
import com.propshare.backend.repository.AssetRepository;
import com.propshare.backend.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Service
public class PropertyListingService {

    private final AssetRepository assetRepository;
    private final AssetDocumentRepository documentRepository;
    private final UserRepository userRepository;
    private final FileStorageService fileStorageService;

    public PropertyListingService(AssetRepository assetRepository,
                                  AssetDocumentRepository documentRepository,
                                  UserRepository userRepository,
                                  FileStorageService fileStorageService) {
        this.assetRepository = assetRepository;
        this.documentRepository = documentRepository;
        this.userRepository = userRepository;
        this.fileStorageService = fileStorageService;
    }

    @Transactional
    public PropertySubmissionResponse submitProperty(
            String userEmail,
            String category,
            String title,
            String subtitle,
            Double totalValue,
            Integer totalTokens,
            Double yield,
            String lockupPeriod,
            String description,
            List<MultipartFile> images,
            List<MultipartFile> documents
    ) {
        if (totalValue == null || totalValue <= 0) {
            throw new IllegalArgumentException("Property valuation must be greater than 0");
        }
        if (totalTokens == null || totalTokens <= 0) {
            throw new IllegalArgumentException("Proposed token supply must be greater than 0");
        }
        if (images == null || images.isEmpty()) {
            throw new IllegalArgumentException("At least one property image is required");
        }

        User user = userRepository.findByEmail(userEmail.toLowerCase())
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        double pricePerToken = totalValue / totalTokens;

        Asset asset = Asset.builder()
                .category(category)
                .title(title.trim())
                .subtitle(subtitle != null ? subtitle.trim() : "")
                .totalValue(totalValue)
                .totalValuation(totalValue)
                .totalTokens(totalTokens)
                .availableTokens(totalTokens)
                .proposedPricePerToken(pricePerToken)
                .priceEth(pricePerToken)
                .volumeEth(0.0)
                .yield(yield != null ? yield : 0.0)
                .change(0.0)
                .owners(0)
                .sales(0)
                .lockupPeriod(lockupPeriod != null ? lockupPeriod : "12 months")
                .description(description != null ? description.trim() : "")
                .issuer(user.getFullName())
                .submittedByUserId(user.getId())
                .approvalStatus(ApprovalStatus.PENDING_APPROVAL)
                .listingStatus(ListingStatus.UNPUBLISHED)
                .submittedAt(LocalDateTime.now())
                .build();

        Asset savedAsset = assetRepository.save(asset);

        List<AssetDocument> savedDocs = new ArrayList<>();
        String primaryImageUrl = null;

        for (MultipartFile img : images) {
            String stored = fileStorageService.storeFile(img, DocumentType.IMAGE);
            String url = "http://localhost:8081/api/files/" + stored;
            if (primaryImageUrl == null) {
                primaryImageUrl = url;
            }
            savedDocs.add(documentRepository.save(AssetDocument.builder()
                    .asset(savedAsset)
                    .storedFileName(stored)
                    .originalFileName(img.getOriginalFilename() != null ? img.getOriginalFilename() : stored)
                    .documentType(DocumentType.IMAGE)
                    .contentType(img.getContentType() != null ? img.getContentType() : "image/jpeg")
                    .fileSize(img.getSize())
                    .fileUrl(url)
                    .build()));
        }

        if (documents != null) {
            for (MultipartFile doc : documents) {
                if (doc.isEmpty()) continue;
                String stored = fileStorageService.storeFile(doc, DocumentType.SUPPORTING_DOCUMENT);
                String url = "http://localhost:8081/api/files/" + stored;
                savedDocs.add(documentRepository.save(AssetDocument.builder()
                        .asset(savedAsset)
                        .storedFileName(stored)
                        .originalFileName(doc.getOriginalFilename() != null ? doc.getOriginalFilename() : stored)
                        .documentType(DocumentType.SUPPORTING_DOCUMENT)
                        .contentType(doc.getContentType() != null ? doc.getContentType() : "application/pdf")
                        .fileSize(doc.getSize())
                        .fileUrl(url)
                        .build()));
            }
        }

        savedAsset.setImage(primaryImageUrl);
        savedAsset = assetRepository.save(savedAsset);

        return toResponse(savedAsset, savedDocs);
    }

    public List<PropertySubmissionResponse> getMySubmissions(String userEmail) {
        User user = userRepository.findByEmail(userEmail.toLowerCase())
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        return assetRepository.findBySubmittedByUserIdOrderBySubmittedAtDesc(user.getId())
                .stream()
                .map(asset -> toResponse(asset, documentRepository.findByAssetIdOrderByIdAsc(asset.getId())))
                .toList();
    }

    public List<PropertySubmissionResponse> getAllForAdmin() {
        return assetRepository.findAllByOrderByIdDesc()
                .stream()
                .map(asset -> toResponse(asset, documentRepository.findByAssetIdOrderByIdAsc(asset.getId())))
                .toList();
    }

    public List<PropertySubmissionResponse> getPendingForAdmin() {
        return assetRepository.findByApprovalStatusOrderBySubmittedAtDesc(ApprovalStatus.PENDING_APPROVAL)
                .stream()
                .map(asset -> toResponse(asset, documentRepository.findByAssetIdOrderByIdAsc(asset.getId())))
                .toList();
    }

    public PropertySubmissionResponse getPropertyForAdmin(Long assetId) {
        Asset asset = assetRepository.findById(assetId)
                .orElseThrow(() -> new IllegalArgumentException("Property not found"));
        return toResponse(asset, documentRepository.findByAssetIdOrderByIdAsc(assetId));
    }

    @Transactional
    public PropertySubmissionResponse approveProperty(Long assetId, String adminEmail) {
        User admin = userRepository.findByEmail(adminEmail.toLowerCase())
                .orElseThrow(() -> new IllegalArgumentException("Admin user not found"));
        Asset asset = assetRepository.findById(assetId)
                .orElseThrow(() -> new IllegalArgumentException("Property not found"));

        asset.setApprovalStatus(ApprovalStatus.APPROVED);
        asset.setListingStatus(ListingStatus.PUBLISHED);
        asset.setReviewedAt(LocalDateTime.now());
        asset.setReviewedByAdminId(admin.getId());
        asset.setRejectionReason(null);

        Asset saved = assetRepository.save(asset);
        return toResponse(saved, documentRepository.findByAssetIdOrderByIdAsc(assetId));
    }

    @Transactional
    public PropertySubmissionResponse rejectProperty(Long assetId, String adminEmail, String reason) {
        User admin = userRepository.findByEmail(adminEmail.toLowerCase())
                .orElseThrow(() -> new IllegalArgumentException("Admin user not found"));
        Asset asset = assetRepository.findById(assetId)
                .orElseThrow(() -> new IllegalArgumentException("Property not found"));

        asset.setApprovalStatus(ApprovalStatus.REJECTED);
        asset.setListingStatus(ListingStatus.UNPUBLISHED);
        asset.setReviewedAt(LocalDateTime.now());
        asset.setReviewedByAdminId(admin.getId());
        asset.setRejectionReason(reason.trim());

        Asset saved = assetRepository.save(asset);
        return toResponse(saved, documentRepository.findByAssetIdOrderByIdAsc(assetId));
    }

    @Transactional
    public PropertySubmissionResponse updateListingStatus(Long assetId, ListingStatus listingStatus) {
        Asset asset = assetRepository.findById(assetId)
                .orElseThrow(() -> new IllegalArgumentException("Property not found"));

        if (listingStatus == ListingStatus.PUBLISHED && asset.getApprovalStatus() != ApprovalStatus.APPROVED) {
            throw new IllegalArgumentException("Only approved properties can be published");
        }

        asset.setListingStatus(listingStatus);
        Asset saved = assetRepository.save(asset);
        return toResponse(saved, documentRepository.findByAssetIdOrderByIdAsc(assetId));
    }

    private PropertySubmissionResponse toResponse(Asset asset, List<AssetDocument> docs) {
        List<AssetDocumentResponse> docResponses = docs.stream()
                .map(d -> new AssetDocumentResponse(
                        d.getId(),
                        d.getOriginalFileName(),
                        d.getDocumentType(),
                        d.getContentType(),
                        d.getFileSize(),
                        d.getFileUrl(),
                        d.getUploadedAt()
                ))
                .toList();

        return new PropertySubmissionResponse(
                asset.getId(),
                asset.getCategory(),
                asset.getTitle(),
                asset.getSubtitle(),
                asset.getTotalValue(),
                asset.getTotalTokens(),
                asset.getAvailableTokens(),
                asset.getProposedPricePerToken(),
                asset.getYield(),
                asset.getLockupPeriod(),
                asset.getDescription(),
                asset.getImage(),
                asset.getIssuer(),
                asset.getSubmittedByUserId(),
                asset.getApprovalStatus(),
                asset.getListingStatus(),
                asset.getSubmittedAt(),
                asset.getReviewedAt(),
                asset.getRejectionReason(),
                docResponses
        );
    }
}