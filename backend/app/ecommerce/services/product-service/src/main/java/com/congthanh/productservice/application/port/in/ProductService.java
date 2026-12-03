package com.congthanh.productservice.application.port.in;

import com.congthanh.productservice.application.dto.ProductDTO;
import com.congthanh.productservice.application.dto.request.ChangeSpecificationsRequest;
import com.congthanh.productservice.application.dto.request.CreateProductRequest;
import com.congthanh.productservice.application.dto.request.UpdateProductRequest;
import com.congthanh.productservice.application.dto.response.ResponseWithPagination;
import com.congthanh.productservice.application.dto.response.VariantValueResponse;
import com.congthanh.productservice.application.dto.viewmodel.ProductDetailVm;
import com.congthanh.productservice.application.dto.viewmodel.ProductVariantVm;
import com.congthanh.productservice.application.dto.viewmodel.ProductVm;
import com.congthanh.productservice.domain.model.Product;
import com.congthanh.productservice.domain.model.enums.ProductStatus;

import java.util.Collection;
import java.util.List;

public interface ProductService {

    ResponseWithPagination<ProductDTO> getAllProduct(Integer page, Integer limit);

    ProductDTO getProductById(Long id);

    ProductDTO getProductDetailById(Long id);

    ProductDTO getProductDTOBySlug(String slug);

    ProductVm getProductVmBySlug(String slug);

    ProductDetailVm getProductDetailBySlug(String slug);

    ProductDTO createProduct(CreateProductRequest request, String ownerId);

    ProductDTO updateProduct(UpdateProductRequest request);

    ProductDTO changeSpecifications(Long id, ChangeSpecificationsRequest request);

    ProductDTO changeStatus(Long id, ProductStatus status);

    void deleteProduct(Long id);

    List<ProductVariantVm> getProductVariationsByParentId(Long parentId);

    List<VariantValueResponse> getVariantOptionGroups(Long productId);

    ResponseWithPagination<ProductDTO> getProductByCategoryId(String categoryId, int page, int limit);

    ResponseWithPagination<ProductDTO> getProductByCategorySlug(String slug, int page, int limit);

    ResponseWithPagination<ProductDTO> getFeaturedProducts(int page, int limit);

    List<Product> findByIds(Collection<Long> ids);

    List<ProductDTO> searchProduct(String keyword);
}
