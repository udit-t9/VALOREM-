package com.propshare.backend.repository;

import com.propshare.backend.entity.ApprovalStatus;
import com.propshare.backend.entity.Asset;
import com.propshare.backend.entity.ListingStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface AssetRepository extends JpaRepository<Asset, Long> {

    List<Asset> findByCategory(String category);

    List<Asset> findByApprovalStatusAndListingStatus(ApprovalStatus approvalStatus, ListingStatus listingStatus);

    List<Asset> findByCategoryAndApprovalStatusAndListingStatus(String category, ApprovalStatus approvalStatus, ListingStatus listingStatus);

    Optional<Asset> findByIdAndApprovalStatusAndListingStatus(Long id, ApprovalStatus approvalStatus, ListingStatus listingStatus);

    List<Asset> findBySubmittedByUserIdOrderBySubmittedAtDesc(Long submittedByUserId);

    List<Asset> findByApprovalStatusOrderBySubmittedAtDesc(ApprovalStatus approvalStatus);

    List<Asset> findAllByOrderByIdDesc();
}