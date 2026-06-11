import { useState, useEffect, useCallback } from "react";
import PageBreadcrumb from "../components/common/PageBreadCrumb";
import ComponentCard from "../components/common/ComponentCard";
import PageMeta from "../components/common/PageMeta";
import { PencilIcon, TrashBinIcon } from "../icons";
import {
  apiService,
  ProductResponse,
  CategoryResponse,
  SubcategoryResponse,
  UnitResponse,
  ProductStockType,
  ProductSearchCriteria,
} from "../services/apiService";
import FilterableTable, {
  FilterableTableColumn,
  FilterableTableRow,
} from "./Tables/FilterableTable";
import Input from "../components/form/input/InputField";
import Combobox from "../components/form/Combobox";
import FileInput from "../components/form/input/FileInput";

export default function ProductManagement() {
  // ── Meta state ──────────────────────────────────────────────────────────────
  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [subcategories, setSubcategories] = useState<SubcategoryResponse[]>([]);
  const [units, setUnits] = useState<UnitResponse[]>([]);

  // ── Form state ───────────────────────────────────────────────────────────────
  const [showForm, setShowForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ProductResponse | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    baseUnitId: 0,
    subCategoryId: 0,
    productStockType: "SHARED" as ProductStockType,
    priority: 0,
  });
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>("");
  const [saving, setSaving] = useState(false);

  // ── Table state ──────────────────────────────────────────────────────────────
  const [page, setPage] = useState(0);
  const [pageSize] = useState(20);
  const [total, setTotal] = useState(0);
  const [tableData, setTableData] = useState<FilterableTableRow[]>([]);
  const [tableLoading, setTableLoading] = useState(true);
  const [tableError, setTableError] = useState<string | null>(null);
  const [filters, setFilters] = useState<Record<string, string>>({
    Name: "",
    Description: "",
    Category: "",
    Subcategory: "",
    Unit: "",
    StockType: "",
  });

  // columns are stable — no need for useState
  const columns: FilterableTableColumn[] = [
    {
      key: "ID",
      label: "ID",
      filterable: false,
    },
    {
      key: "Image",
      label: "Image",
      filterable: false,
      render: (value) =>
        value ? (
          <img
            src={value as string}
            alt="product"
            className="h-12 w-12 rounded object-cover"
          />
        ) : (
          <div className="flex h-12 w-12 items-center justify-center rounded bg-gray-200 dark:bg-gray-700">
            <span className="text-xs text-gray-500 dark:text-gray-400">
              No img
            </span>
          </div>
        ),
    },
    { key: "Name", label: "Name", type: "text", filterable: true },
    {
      key: "Description",
      label: "Description",
      filterable: true,
      render: (value) => (
        <span className="line-clamp-2 max-w-xs text-sm text-gray-600 dark:text-gray-300">
          {value as string}
        </span>
      ),
    },
    { key: "Category", 
      label: "Category", 
      type: "select", 
      options: categories.map((category) => ({
        label: category.name,
        value: category.id.toString(),
      })),
      filterable: true 
    },
    { key: "Subcategory", 
      label: "Subcategory", 
      type: "select", 
      options: subcategories.map((subcategory) => ({
        label: subcategory.name,
        value: subcategory.id.toString(),
      })),
      filterable: true 
    },
    { key: "Unit", 
      label: "Unit", 
      type: "select",
      options: units.map((unit) => ({
        label: unit.name,
        value: unit.id.toString(),
      })), 
      filterable: true },
    {
      key: "StockType",
      label: "Stock Type",
      type: "select",
      options: (["SHARED", "VARIANT"] as ProductStockType[]).map((value) => ({
        label: value,
        value,
      })),
      filterable: true,
      render: (value) => {
        const stockType = value as ProductStockType;

        return (
          <span
            className={`rounded px-2 py-1 text-xs font-medium ${
              stockType === "SHARED"
                ? "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200"
                : "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
            }`}
          >
            {stockType}
          </span>
        );
      },
    },
    { key: "Priority", label: "Priority", type: "text", filterable: false },
    {
      key: "Actions",
      label: "Actions",
      filterable: false,
      render: (_value, row) => (
        <div className="flex gap-3">
          <button
            onClick={() => handleEditById(row.__raw as ProductResponse)}
            className="text-blue-600 hover:text-blue-800"
          >
            <PencilIcon />
          </button>
          <button
            onClick={() => handleDelete(row.ID as number)}
            className="text-red-600 hover:text-red-800"
          >
            <TrashBinIcon />
          </button>
        </div>
      ),
    },
  ];

  // ── Helpers ──────────────────────────────────────────────────────────────────
  const findSubcategoryName = (id: number | string) =>
    subcategories.find((s) => s.id === Number(id))?.name || "Unknown";

  const findUnitName = (id: number | string) =>
    units.find((u) => u.id === Number(id))?.name || "Unknown";

  const findCategoryNameBySubcategoryId = (subcategoryId: number | string) => {
    const sub = subcategories.find((s) => s.id === Number(subcategoryId));
    return sub
      ? categories.find((c) => c.id === sub.categoryId)?.name || "Unknown"
      : "Unknown";
  };

  const mapProductsToRows = (products: ProductResponse[]): FilterableTableRow[] =>
    products.map((p) => ({
      ID: p.id,
      Image: p.imageUrl ? apiService.getImageUrl(p.imageUrl) : "",
      Name: p.name,
      Description: p.description,
      Category: findCategoryNameBySubcategoryId(p.subCategoryId),
      Subcategory: findSubcategoryName(p.subCategoryId),
      Unit: findUnitName(p.baseUnitId),
      StockType: p.productStockType,
      Priority: p.priority,
      Actions: p.id,
      __raw: p,
    }));

  // ── Load meta data (categories / subcategories / units) once ────────────────
  useEffect(() => {
    const loadMeta = async () => {
      try {
        const [c, s, u] = await Promise.all([
          apiService.getCategories(),
          apiService.getSubcategories(),
          apiService.getUnits(),
        ]);
        setCategories(c);
        setSubcategories(s);
        setUnits(u);
      } catch (error) {
        console.error("Error loading meta data:", error);
      }
    };
    loadMeta();
  }, []);

  // ── Search / fetch table data ────────────────────────────────────────────────
  const fetchProducts = useCallback(async () => {
    try {
      setTableLoading(true);
      setTableError(null);

      // find IDs from the filter string values
      const matchedCategory = categories.find(
        (c) => c.name.toLowerCase() === filters.Category.toLowerCase()
      );
      const matchedSubcategory = subcategories.find(
        (s) => s.name.toLowerCase() === filters.Subcategory.toLowerCase()
      );
      const matchedUnit = units.find(
        (u) => u.shortName.toLowerCase() === filters.Unit.toLowerCase()
      );

      const criteria: ProductSearchCriteria = {
        productName: filters.Name || "",
        productDescription: filters.Description || "",
        categoryId: filters.Category ? Number(filters.Category) : 0,
        subcategoryId: filters.Subcategory ? Number(filters.Subcategory) : 0,
        unitId: filters.Unit ? Number(filters.Unit) : 0,
        productStockType: (filters.StockType as ProductStockType) || "" as ProductStockType,
      };

      const response = await apiService.searchProduct(criteria, page, pageSize);

      setTableData(mapProductsToRows(response.content));
      setTotal(response.totalElements);
    } catch (err) {
      setTableError("Failed to load products.");
      console.error(err);
    } finally {
      setTableLoading(false);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters, page, pageSize, categories, subcategories, units]);

  // debounce: wait 400ms after filters change before calling API
  useEffect(() => {
    if (!categories.length || !subcategories.length || !units.length) return;

    const timer = setTimeout(() => {
      fetchProducts();
    }, 400);

    return () => clearTimeout(timer);
  }, [fetchProducts, categories, subcategories, units]);

  const handleFilterChange = (key: string, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setPage(0);
  };

  // ── CRUD handlers ────────────────────────────────────────────────────────────
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const isNewProduct = !editingProduct;
    if (
      !formData.name.trim() ||
      !formData.description.trim() ||
      !formData.baseUnitId ||
      !formData.subCategoryId
    )
      return;
    if (isNewProduct && !imageFile) {
      alert("Please select an image for the product.");
      return;
    }

    try {
      setSaving(true);
      const payload = new FormData();
      payload.append("name", formData.name.trim());
      payload.append("description", formData.description.trim());
      payload.append("baseUnitId", String(formData.baseUnitId));
      payload.append("subCategoryId", String(formData.subCategoryId));
      payload.append("productStockType", formData.productStockType);
      payload.append("priority", String(formData.priority));
      if (imageFile) payload.append("image", imageFile);

      if (editingProduct) {
        payload.append("id", String(editingProduct.id));
        await apiService.updateProduct(payload);
      } else {
        await apiService.saveProduct(payload);
      }

      await fetchProducts();
      handleCancel();
    } catch (error) {
      console.error("Error saving product:", error);
      alert("Failed to save product");
    } finally {
      setSaving(false);
    }
  };

  const handleEditById = (product: ProductResponse) => {
    setEditingProduct(product);
    setFormData({
      name: product.name,
      description: product.description,
      baseUnitId: product.baseUnitId,
      subCategoryId: product.subCategoryId,
      productStockType: product.productStockType,
      priority: product.priority,
    });
    setImageFile(null);
    setImagePreview(
      product.imageUrl ? apiService.getImageUrl(product.imageUrl) : ""
    );
    setShowForm(true);
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Are you sure you want to delete this product?")) return;
    try {
      await apiService.deleteProduct(id);
      await fetchProducts();
    } catch (error) {
      console.error("Error deleting product:", error);
      alert("Failed to delete product");
    }
  };

  const handleCancel = () => {
    setShowForm(false);
    setEditingProduct(null);
    setFormData({
      name: "",
      description: "",
      baseUnitId: 0,
      subCategoryId: 0,
      productStockType: "SHARED",
      priority: 0,
    });
    setImageFile(null);
    setImagePreview("");
  };

  // ── Render ───────────────────────────────────────────────────────────────────
  return (
    <div>
      <PageMeta
        title="Product Management | Admin Dashboard"
        description="Manage products"
      />
      <PageBreadcrumb pageTitle="Product Management" />

      <div className="space-y-6">
        <ComponentCard title="Products">
          <div className="mb-4 flex items-center justify-between">
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Manage your products
            </p>
            <button
              onClick={() => setShowForm(true)}
              className="rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
            >
              Add Product
            </button>
          </div>

          {/* ── Form ── */}
          {showForm && (
            <div className="mb-6 rounded-lg border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-800">
              <h3 className="mb-4 text-lg font-medium text-gray-900 dark:text-white">
                {editingProduct ? "Edit Product" : "Add New Product"}
              </h3>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <Input
                    label="Name"
                    value={formData.name}
                    onChange={(e) =>
                      setFormData((s) => ({ ...s, name: e.target.value }))
                    }
                    required
                  />
                </div>
                <div>
                  <Input
                    label="Description"
                    value={formData.description}
                    onChange={(e) =>
                      setFormData((s) => ({
                        ...s,
                        description: e.target.value,
                      }))
                    }
                    required
                  />
                </div>
                <div>
                <FileInput
                  label="Product Image"
                  accept="image/*"
                  required={!editingProduct}
                  onChange={(e) => {
                    const file = e.target.files?.[0] ?? null;
                    setImageFile(file);
                    setImagePreview(file ? URL.createObjectURL(file) : "");
                  }}
                />

                {imagePreview && (
                  <div className="mt-2">
                    <p className="mb-1 text-xs text-gray-500 dark:text-gray-400">
                      Preview:
                    </p>
                    <img
                      src={imagePreview}
                      alt="Product preview"
                      className="h-24 w-24 rounded-lg object-cover border border-gray-200 dark:border-gray-700"
                    />
                  </div>
                )}
              </div>

                <Combobox
                  label="Unit"
                  value={formData.baseUnitId}
                  options={units.map((unit) => ({
                    value: unit.id,
                    label: unit.shortName,
                  }))}
                  placeholder="Select unit"
                  onChange={(value) =>
                    setFormData((s) => ({
                      ...s,
                      baseUnitId: Number(value),
                    }))
                  }
                />
                <Combobox
                  label="Subcategory"
                  value={formData.subCategoryId}
                  options={subcategories.map((sub) => ({
                    value: sub.id,
                    label: sub.name,
                  }))}
                  placeholder="Select subcategory"
                  onChange={(value) =>
                    setFormData((s) => ({
                      ...s,
                      subCategoryId: Number(value),
                    }))
                  }
                />
                <Combobox
                  label="Stock Type"
                  value={formData.productStockType}
                  options={[
                    {
                      value: "SHARED",
                      label: "Shared",
                      secondary: "Single stock for all variants",
                    },
                    {
                      value: "VARIANT",
                      label: "Variant",
                      secondary: "Separate stock per variant",
                    },
                  ]}
                  placeholder="Select stock type"
                  onChange={(value) =>
                    setFormData((s) => ({
                      ...s,
                      productStockType: value as ProductStockType,
                    }))
                  }
                />
                <div>
                  <Input
                    label="Priority"
                    type="number"
                    value={formData.priority}
                    onChange={(e) =>
                      setFormData((s) => ({
                        ...s,
                        priority: Number(e.target.value),
                      }))
                    }
                    required
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-lg bg-blue-600 px-4 py-2 text-white disabled:opacity-50"
                  >
                    {saving ? "Saving..." : editingProduct ? "Update" : "Create"}
                  </button>
                  <button
                    type="button"
                    onClick={handleCancel}
                    className="rounded-lg bg-gray-500 px-4 py-2 text-white hover:bg-gray-600"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* ── Table ── */}
          <FilterableTable
            columns={columns}
            data={tableData}
            filters={filters}
            loading={tableLoading}
            error={tableError}
            onFilterChange={handleFilterChange}
            page={page}
            pageSize={pageSize}
            total={total}
            onPageChange={setPage}
          />
        </ComponentCard>
      </div>
    </div>
  );
}
