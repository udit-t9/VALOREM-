package com.propshare.backend.controller;

import com.propshare.backend.dto.PropertySubmissionResponse;
import com.propshare.backend.service.FileStorageService;
import com.propshare.backend.service.PropertyListingService;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.nio.file.Files;
import java.util.List;

@RestController
@RequestMapping("/api")
public class PropertyListingController {

    private final PropertyListingService propertyListingService;
    private final FileStorageService fileStorageService;

    public PropertyListingController(PropertyListingService propertyListingService,
                                     FileStorageService fileStorageService) {
        this.propertyListingService = propertyListingService;
        this.fileStorageService = fileStorageService;
    }

    @PostMapping(value = "/properties", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<PropertySubmissionResponse> submitProperty(
            Authentication authentication,
            @RequestParam String category,
            @RequestParam String title,
            @RequestParam(required = false, defaultValue = "") String subtitle,
            @RequestParam Double totalValue,
            @RequestParam Integer totalTokens,
            @RequestParam(required = false, defaultValue = "0.0") Double yield,
            @RequestParam(required = false, defaultValue = "12 months") String lockupPeriod,
            @RequestParam(required = false, defaultValue = "") String description,
            @RequestPart("images") List<MultipartFile> images,
            @RequestPart(value = "documents", required = false) List<MultipartFile> documents
    ) {
        PropertySubmissionResponse response = propertyListingService.submitProperty(
                authentication.getName(),
                category,
                title,
                subtitle,
                totalValue,
                totalTokens,
                yield,
                lockupPeriod,
                description,
                images,
                documents
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping("/properties/my-submissions")
    public ResponseEntity<List<PropertySubmissionResponse>> getMySubmissions(Authentication authentication) {
        return ResponseEntity.ok(propertyListingService.getMySubmissions(authentication.getName()));
    }

    @GetMapping("/files/{fileName:.+}")
    public ResponseEntity<Resource> serveFile(@PathVariable String fileName) {
        Resource resource = fileStorageService.loadAsResource(fileName);
        String contentType = MediaType.APPLICATION_OCTET_STREAM_VALUE;
        try {
            String probed = Files.probeContentType(resource.getFile().toPath());
            if (probed != null) contentType = probed;
        } catch (Exception ignored) {}

        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_TYPE, contentType)
                .body(resource);
    }
}