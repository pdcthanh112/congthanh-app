package com.congthanh.productservice.adapter.in.web;

import com.congthanh.commonservice.constants.ResponseStatus;
import com.congthanh.productservice.application.dto.IdText;
import com.congthanh.productservice.application.dto.ProductViewDTO;
import com.congthanh.productservice.application.dto.request.AddProductViewRequest;
import com.congthanh.commonservice.model.response.Response;
import com.congthanh.productservice.application.port.in.ProductViewService;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/ecommerce/product-view")
@Tag(name = "Product View API", description = "Product View API in CongThanhApp - Ecommerce")
@RequiredArgsConstructor
public class ProductViewController {

    private final ProductViewService productViewService;

    @GetMapping("/get-total-view-product")
    public ResponseEntity<Response<Long>> getTotalViewOfProduct(@RequestParam("product") Long productId) {
        long result = productViewService.getTotalViewOfProduct(productId);
        Response<Long> response = new Response<>();
        response.setData(result);
        response.setStatus(ResponseStatus.STATUS_SUCCESS);
        response.setMessage("Get all successfully");
        return ResponseEntity.ok().body(response);
    }

    @PostMapping("/add-product-view")
    public ResponseEntity<Response<ProductViewDTO>> addProductView(@RequestBody AddProductViewRequest requestData) {
        ProductViewDTO result = productViewService.addProductView(IdText.require("productId", requestData.productId()), requestData.customerId());
        Response<ProductViewDTO> response = new Response<>();
        response.setData(result);
        response.setStatus(ResponseStatus.STATUS_SUCCESS);
        response.setMessage("Get all successfully");
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }
}
