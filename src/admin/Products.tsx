import { Minus, Package, Plus, Search } from 'lucide-react'
import { formatPeso } from '../utils/checkout'
import type { DashboardModel } from './AdminDashboard'

export default function Products({ productsLoading, stockDrafts, savingProductId, stockFeedback, productSearch, setProductSearch, productForm, setProductForm, editingProductId, showProductForm, savingProduct, productFormError, productFormSuccess, deletingProductId, filteredProducts, updateStockDraft, adjustStockDraft, saveStock, openAddProductForm, openEditProductForm, closeProductForm, saveProduct, deleteProduct, getStockStatus }: Pick<DashboardModel, 'productsLoading' | 'stockDrafts' | 'savingProductId' | 'stockFeedback' | 'productSearch' | 'setProductSearch' | 'productForm' | 'setProductForm' | 'editingProductId' | 'showProductForm' | 'savingProduct' | 'productFormError' | 'productFormSuccess' | 'deletingProductId' | 'filteredProducts' | 'updateStockDraft' | 'adjustStockDraft' | 'saveStock' | 'openAddProductForm' | 'openEditProductForm' | 'closeProductForm' | 'saveProduct' | 'deleteProduct' | 'getStockStatus'>) {
  return (<section className="admin-orders-section">
            <div className="admin-section-heading">
              <div>
                <h2>Product Catalog</h2>
                <p>Manage products, stock, and availability.</p>
              </div>

              <div className="admin-product-heading-actions">
                <span>{filteredProducts.length} products</span>

                <button
                  type="button"
                  className="admin-stock-save admin-product-add-button"
                  disabled={savingProduct} onClick={openAddProductForm}
                >
                  <Plus size={15} />
                  Add Product
                </button>
              </div>
            </div>


            <div className="admin-order-filters">
              <div className="admin-search">
                <Search size={18} />
                <input
                  type="search"
                  aria-label="Search products" placeholder="Search product or category..."
                  value={productSearch}
                  onChange={(event) => setProductSearch(event.target.value)}
                />
              </div>
            </div>

            {showProductForm && (
              <div className="admin-product-form">
                <div className="admin-product-form-heading">
                  <div>
                    <h3>
                      {editingProductId ? 'Edit Product' : 'Add New Product'}
                    </h3>
                    <p>Enter the product information below.</p>
                  </div>
                </div>

                <div className="admin-product-form-grid">
                  <label>
                    Product Name *
                    <input
                      type="text"
                      value={productForm.name}
                      onChange={(event) =>
                        setProductForm((previous) => ({
                          ...previous,
                          name: event.target.value,
                        }))
                      }
                      placeholder="Enter product name"
                    />
                  </label>

                  <label>
                    Category *
                    <input
                      type="text"
                      value={productForm.category}
                      onChange={(event) =>
                        setProductForm((previous) => ({
                          ...previous,
                          category: event.target.value,
                        }))
                      }
                      placeholder="Enter category"
                    />
                  </label>

                  <label>
                    Price (₱) *
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={productForm.price}
                      onChange={(event) =>
                        setProductForm((previous) => ({
                          ...previous,
                          price: event.target.value,
                        }))
                      }
                      placeholder="Enter price"
                    />
                  </label>

                  <label>
                    Initial Stock *
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={productForm.stock_quantity}
                      onChange={(event) =>
                        setProductForm((previous) => ({
                          ...previous,
                          stock_quantity: event.target.value,
                        }))
                      }
                      placeholder="Enter stock quantity"
                    />
                  </label>

                  <label className="admin-product-form-full">
                    Description *
                    <textarea
                      value={productForm.description}
                      onChange={(event) =>
                        setProductForm((previous) => ({
                          ...previous,
                          description: event.target.value,
                        }))
                      }
                      placeholder="Enter product description"
                      rows={3}
                    />
                  </label>

                  <label>
                    Fragrance Notes
                    <input
                      type="text"
                      value={productForm.notes}
                      onChange={(event) =>
                        setProductForm((previous) => ({
                          ...previous,
                          notes: event.target.value,
                        }))
                      }
                      placeholder="e.g. Rose, Vanilla, Musk"
                    />
                    <small>Separate each note with a comma.</small>
                  </label>

                  <label>
                    Tone
                    <input
                      type="text"
                      value={productForm.tone}
                      onChange={(event) =>
                        setProductForm((previous) => ({
                          ...previous,
                          tone: event.target.value,
                        }))
                      }
                      placeholder="e.g. rose"
                    />
                  </label>

                  <label className="admin-product-form-full">
                    Product Image URL
                    <input
                      type="url"
                      value={productForm.image}
                      onChange={(event) =>
                        setProductForm((previous) => ({
                          ...previous,
                          image: event.target.value,
                        }))
                      }
                      placeholder="https://example.com/product-image.jpg"
                    />
                  </label>

                  <label className="admin-product-form-checkbox">
                    <input
                      type="checkbox"
                      checked={productForm.is_active}
                      onChange={(event) =>
                        setProductForm((previous) => ({
                          ...previous,
                          is_active: event.target.checked,
                        }))
                      }
                    />
                    Active Product
                  </label>
                </div>

                {productFormError && (
                  <div className="admin-product-form-error">
                    {productFormError}
                  </div>
                )}

                <div className="admin-product-form-actions">
                  <button
                    type="button"
                    className="admin-button"
                    onClick={closeProductForm}
                    disabled={savingProduct}
                  >
                    Cancel
                  </button>

                  <button
                    type="button"
                    className="admin-stock-save"
                    onClick={() => void saveProduct()}
                    disabled={savingProduct}
                  >
                    {savingProduct
                      ? 'Saving...'
                      : editingProductId
                        ? 'Save Changes'
                        : 'Add Product'}
                  </button>
                </div>
              </div>
            )}

            {!showProductForm && productFormError && <p role="alert" className="admin-product-form-error">{productFormError}</p>}
{productFormSuccess && (
              <div className="admin-product-form-success">
                {productFormSuccess}
              </div>
            )}
        
            {productsLoading ? (
              <div className="admin-empty">Loading products...</div>
            ) : filteredProducts.length === 0 ? (
              <div className="admin-empty">No products found.</div>
            ) : (
              <div className="admin-order-list admin-product-list">
                {filteredProducts.map((product) => {
                  const stockValue = stockDrafts[product.id] ?? '0'
                  const currentStock = Number(stockValue || 0)
                  const stockStatus = getStockStatus(currentStock)
                  const isSaving = savingProductId !== null || savingProduct || deletingProductId !== null
                  const hasChanges =
                    stockValue !== String(product.stock_quantity ?? 0)
                  const feedback = stockFeedback[product.id]

                  return (
                    <article
                      className="admin-order-card admin-product-card"
                      key={product.id}
                    >
                      <div className="admin-product-management">
                        <div className="admin-product-info">
                          {product.image ? (
                            <img
                              loading="lazy" width="80" height="80" src={product.image} onError={e => { e.currentTarget.src = "/alt.svg" }}
                              alt={product.name}
                              className="admin-product-image"
                            />
                          ) : (
                            <div className="admin-product-image admin-product-image-placeholder">
                              <Package size={24} />
                            </div>
                          )}

                          <div className="admin-product-details">
                            <strong>{product.name}</strong>
                            <span>{product.category}</span>
                            <span className="admin-product-price">
                              {formatPeso(Number(product.price))}
                            </span>
                            <span className={`admin-product-active ${product.is_active ? 'active' : 'inactive'}`}>
                              {product.is_active ? 'Active Product' : 'Inactive Product'}
                            </span>
                          </div>
                        </div>

                          <div className="admin-product-actions">
                            <button
                              type="button"
                              className="admin-button"
                              disabled={isSaving} onClick={() => openEditProductForm(product)}
                            >
                              Edit
                            </button>

                            <button
                              type="button"
                              className="admin-button admin-product-delete-button"
                              onClick={() => void deleteProduct(product)}
                              disabled={isSaving}
                            >
                              {deletingProductId === product.id ? 'Deleting...' : 'Delete'}
                            </button>
                          </div>

                        <div className="admin-stock-management">
                          <div className="admin-stock-heading">
                            <span>Available Stock</span>
                            <span className={`admin-stock-status ${stockStatus.className}`}>
                              {stockStatus.label}
                            </span>
                          </div>

                          <div className="admin-stock-controls">
                            <button
                              type="button"
                              className="admin-stock-adjust"
                              onClick={() => adjustStockDraft(product.id, -1)}
                              disabled={isSaving || currentStock <= 0}
                              aria-label={`Decrease ${product.name} stock`}
                            >
                              <Minus size={16} />
                            </button>

                            <input
                              type="number"
                              min="0"
                              step="1"
                              inputMode="numeric"
                              aria-label={`${product.name} stock quantity`}
                              value={stockValue}
                              onChange={(event) =>
                                updateStockDraft(product.id, event.target.value)
                              }
                              disabled={isSaving}
                            />

                            <button
                              type="button"
                              className="admin-stock-adjust"
                              onClick={() => adjustStockDraft(product.id, 1)}
                              disabled={isSaving}
                              aria-label={`Increase ${product.name} stock`}
                            >
                              <Plus size={16} />
                            </button>
                          </div>

                          <button
                            type="button"
                            className="admin-stock-save"
                            onClick={() => void saveStock(product)}
                            disabled={isSaving || !hasChanges}
                          >
                            {isSaving ? 'Saving...' : 'Save Stock'}
                          </button>

                          {feedback && (
                            <p className={`admin-stock-feedback ${feedback.type}`}>
                              {feedback.message}
                            </p>
                          )}
                        </div>
                      </div>
                    </article>
                  )
                })}
              </div>
            )}
          </section>)
}
