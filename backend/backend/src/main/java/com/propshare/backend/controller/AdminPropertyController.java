package com.propshare.backend.controller;

import com.propshare.backend.dto.PropertySubmissionResponse;
import com.propshare.backend.dto.RejectPropertyRequest;
import com.propshare.backend.entity.ListingStatus;
import com.propshare.backend.service.PropertyListingService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin/properties")
@PreAuthorize("hasRole('ADMIN')")
public class AdminPropertyController {

    private final PropertyListingService propertyListingService;

    public AdminPropertyController(PropertyListingService propertyListingService) {
        this.propertyListingService = propertyListingService;
    }

    @GetMapping
    public ResponseEntity<List<PropertySubmissionResponse>> getAllProperties() {
        return ResponseEntity.ok(propertyListingService.getAllForAdmin());
    }

    @GetMapping("/pending")
    public ResponseEntity<List<PropertySubmissionResponse>> getPendingProperties() {
        return ResponseEntity.ok(propertyListingService.getPendingForAdmin());
    }

    @GetMapping("/{id}")
    public ResponseEntity<PropertySubmissionResponse> getProperty(@PathVariable Long id) {
        return ResponseEntity.ok(propertyListingService.getPropertyForAdmin(id));
    }

    @PostMapping("/{id}/approve")
    public ResponseEntity<PropertySubmissionResponse> approve(@PathVariable Long id,
                                                              Authentication authentication) {
        return ResponseEntity.ok(propertyListingService.approveProperty(id, authentication.getName()));
    }

    @PostMapping("/{id}/reject")
    public ResponseEntity<PropertySubmissionResponse> reject(@PathVariable Long id,
                                                             @Valid @RequestBody RejectPropertyRequest request,
                                                             Authentication authentication) {
        return ResponseEntity.ok(propertyListingService.rejectProperty(id, authentication.getName(), request.reason()));
    }

    @PatchMapping("/{id}/listing-status")
    public ResponseEntity<PropertySubmissionResponse> updateListingStatus(@PathVariable Long id,
                                                                          @RequestParam ListingStatus status) {
        return ResponseEntity.ok(propertyListingService.updateListingStatus(id, status));
    }
}