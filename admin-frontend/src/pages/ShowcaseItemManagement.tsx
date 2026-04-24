import { useState, useEffect, useMemo } from "react";
import PageBreadcrumb from "../components/common/PageBreadCrumb";
import ComponentCard from "../components/common/ComponentCard";
import PageMeta from "../components/common/PageMeta";
import { PencilIcon, TrashBinIcon } from "../icons";
import {
  apiService,
  ShowcaseItemResponse,
  ProductResponse,
  CategoryResponse,
  SubcategoryResponse,
} from "../services/apiService";
import FilterableTable, {
  FilterableTableColumn,
  FilterableTableRow,
} from "./Tables/FilterableTable";
import Input from "../components/form/input/InputField";
import Combobox from "../components/form/Combobox";
import FileInput from "../components/form/input/FileInput";

interface ShowcaseItemFormData {
  productId: number | undefined;
  categoryId: number | undefined;
  subCategoryId: number | undefined;
  mini: boolean;
  priority: number;
}

const initialFormData: ShowcaseItemFormData = {
  productId: undefined,
  categoryId: undefined,
  subCategoryId: undefined,
  mini: false,
  priority: 0,
};

export default function ShowcaseItemManagement() {
  const [products, setProducts] = useState<ProductResponse[]>([]);
  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [subcategories, setSubcategories] = useState<SubcategoryResponse[]>([]);

  const [showForm, setShowForm] = useState(false);
  const [editingItem, setEditingItem] = useState<ShowcaseItemResponse | null>(null);
  const [formData, setFormData] = useState<ShowcaseItemFormData>(initialFormData);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>("");
  const [saving, setSaving] = useState(false);

  const [page, setPage] = useState(0);
  const [pageSize] = useState(20);
  const [total, setTotal] = useState(0);
  const [filters, setFilters] = useState<Record<string, string>>({
    Product: "",
    Category: "",
    Subcategory: "",
    Mini: "",
  });
  const [tableData, setTableData] = useState<FilterableTableRow[]>([]);
  const [tableLoading, setTableLoading] = useState(true);
  const [tableError, setTableError] = useState<string | null>(null);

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
            alt="showcase"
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
    {
      key: "Product",
      label: "Product",
      type: "text",
      filterable: true,
    },
    {
      key: "Category",
      label: "Category",
      type: "text",
      filterable: true,
    },
    {
      key: "Subcategory",
      label: "Subcategory",
      type: "text",
      filterable: true,
    },
    {
      key: "Mini",
      label: "Mini",
      type: "select",
      options: [
        { label: "Yes", value: "true" },
        { label: "No", value: "false" },
      ],
      filterable: true,
      render: (value) =>
        value ? (
          <span className="rounded px-2 py-1 text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">
            Yes
          </span>
        ) : (
          <span className="rounded px-2 py-1 text-xs font-medium bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300">
            No
          </span>
        ),
    },
    {
      key: "Priority",
      label: "Priority",
      type: "text",
      filterable: false,
    },
    {
      key: "Actions",
      label: "Actions",
      filterable: false,
      render: (_value, row) => (
        <div className="flex gap-3 justify-center">
          <button
            onClick={() => handleEditById(row.__raw as ShowcaseItemResponse)}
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

  const findProductName = (id: number | undefined) =>
    products.find((item) => item.id === id)?.name || "Unknown";

  const findCategoryName = (id: number | undefined) =>
    categories.find((item) => item.id === id)?.name || "None";

  const findSubcategoryName = (id: number | undefined) =>
    subcategories.find((item) => item.id === id)?.name || "None";

  const mapShowcaseItemsToRows = (
    items: ShowcaseItemResponse[]
  ): FilterableTableRow[] =>
    items.map((item) => ({
      ID: item.id,
      Image: item.imageUrl ? apiService.getImageUrl(item.imageUrl) : "",
      Product: item.productName,
      Category: item.categoryName,
      Subcategory: item.subcategoryName,
      Mini: item.mini ?? false,
      Priority: item.priority ?? 0,
      Actions: item.id,
      __raw: item,
    }));

  useEffect(() => {
    const loadMeta = async () => {
      try {
        const [products, categories, subcategories] = await Promise.all([
          apiService.getProducts(),
          apiService.getCategories(),
          apiService.getSubcategories(),
        ]);
        setProducts(products);
        setCategories(categories);
        setSubcategories(subcategories);
      } catch (error) {
        console.error("Error loading metadata:", error);
      }
    };

    loadMeta();
  }, []);

  const fetchShowcaseItems = async () => {
    try {
      setTableLoading(true);
      setTableError(null);

      const response = await apiService.searchShowcaseItems({
        productName: filters.Product,
        categoryName: filters.Category,
        subcategoryName: filters.Subcategory,
        mini: filters.Mini ? filters.Mini === "true" : undefined,
      }, page, pageSize);

      setTableData(mapShowcaseItemsToRows(response.content));
      setTotal(response.totalElements);
      setTableError(null);
    } catch (error) {
      console.error("Error loading showcase items:", error);
      setTableError("Failed to load showcase items.");
    } finally {
      setTableLoading(false);
    }
  };

  useEffect(() => {
    fetchShowcaseItems();
  }, [filters, page, pageSize]);

  const handleFilterChange = (key: string, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setPage(0);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const selectionCount = [
      formData.productId,
      formData.categoryId,
      formData.subCategoryId,
    ].filter((value) => value !== undefined).length;

    if (selectionCount !== 1) {
      alert("Please select exactly one of Product, Category, or Subcategory.");
      return;
    }

    try {
      setSaving(true);
      const payload = new FormData();
      if (formData.productId !== undefined) {
        payload.append("productId", String(formData.productId));
      }
      if (formData.categoryId !== undefined) {
        payload.append("categoryId", String(formData.categoryId));
      }
      if (formData.subCategoryId !== undefined) {
        payload.append("subcategoryId", String(formData.subCategoryId));
      }
      payload.append("mini", String(formData.mini));
      payload.append("priority", String(formData.priority));
      if (imageFile) {
        payload.append("image", imageFile);
      }

      if (editingItem) {
        payload.append("id", String(editingItem.id));
        await apiService.updateShowcaseItem(payload);
      } else {
        await apiService.saveShowcaseItem(payload);
      }

      await fetchShowcaseItems();
      handleCancel();
    } catch (error) {
      console.error("Error saving showcase item:", error);
      alert("Failed to save showcase item.");
    } finally {
      setSaving(false);
    }
  };

  const handleEditById = (item: ShowcaseItemResponse) => {
    setEditingItem(item);
    setFormData({
      productId: item.productId,
      categoryId: item.categoryId ?? undefined,
      subCategoryId: item.subcategoryId ?? undefined,
      mini: item.mini ?? false,
      priority: item.priority ?? 0,
    });
    setImageFile(null);
    setImagePreview(item.imageUrl ? apiService.getImageUrl(item.imageUrl) : "");
    setShowForm(true);
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Are you sure you want to delete this showcase item?")) return;

    try {
      await apiService.deleteShowcaseItem(id);
      await fetchShowcaseItems();
    } catch (error) {
      console.error("Error deleting showcase item:", error);
      alert("Failed to delete showcase item.");
    }
  };

  const handleCancel = () => {
    setShowForm(false);
    setEditingItem(null);
    setFormData(initialFormData);
    setImageFile(null);
    setImagePreview("");
  };

  return (
    <div>
      <PageMeta
        title="Showcase Item Management | Admin Dashboard"
        description="Manage showcase items"
      />
      <PageBreadcrumb pageTitle="Showcase Item Management" />

      <div className="space-y-6">
        <ComponentCard title="Showcase Items">
          <div className="mb-4 flex items-center justify-between">
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Manage your showcase items.
            </p>
            <button
              onClick={() => setShowForm(true)}
              className="rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
            >
              Add Showcase Item
            </button>
          </div>

          {showForm && (
            <div className="mb-6 rounded-lg border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-800">
              <h3 className="mb-4 text-lg font-medium text-gray-900 dark:text-white">
                {editingItem ? "Edit Showcase Item" : "Add New Showcase Item"}
              </h3>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                Select exactly one of Product, Category, or Subcategory. Choosing one will disable the others.
              </p>
              <form onSubmit={handleSubmit} className="space-y-4">
                <Combobox
                  label="Product"
                  value={formData.productId ?? undefined}
                  options={products.map((product) => ({
                    value: product.id,
                    label: product.name,
                  }))}
                  placeholder="Select product"
                  onChange={(value) =>
                    setFormData((s) => ({
                      ...s,
                      productId: value ? Number(value) : undefined,
                      categoryId: undefined,
                      subCategoryId: undefined,
                    }))
                  }
                  disabled={
                    formData.categoryId !== undefined || formData.subCategoryId !== undefined
                  }
                  allowEmpty
                  emptyOptionLabel="None"
                />
                <Combobox
                  label="Category"
                  value={formData.categoryId}
                  options={categories.map((category) => ({
                    value: category.id,
                    label: category.name,
                  }))}
                  placeholder="Select category"
                  onChange={(value) =>
                    setFormData((s) => ({
                      ...s,
                      categoryId: value ? Number(value) : undefined,
                      productId: undefined,
                      subCategoryId: undefined,
                    }))
                  }
                  disabled={
                    formData.productId !== undefined || formData.subCategoryId !== undefined
                  }
                  allowEmpty
                  emptyOptionLabel="None"
                />
                <Combobox
                  label="Subcategory"
                  value={formData.subCategoryId}
                  options={subcategories.map((subcategory) => ({
                    value: subcategory.id,
                    label: subcategory.name,
                  }))}
                  placeholder="Select subcategory"
                  onChange={(value) =>
                    setFormData((s) => ({
                      ...s,
                      subCategoryId: value ? Number(value) : undefined,
                      productId: undefined,
                      categoryId: undefined,
                    }))
                  }
                  disabled={
                    formData.productId !== undefined || formData.categoryId !== undefined
                  }
                  allowEmpty
                  emptyOptionLabel="None"
                />
                <div>
                  <FileInput
                    label="Showcase Image"
                    accept="image/*"
                    required={!editingItem}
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
                        alt="Showcase preview"
                        className="h-24 w-24 rounded-lg object-cover border border-gray-200 dark:border-gray-700"
                      />
                    </div>
                  )}
                </div>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <label className="flex items-center gap-3 rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm text-gray-700 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200">
                    <input
                      type="checkbox"
                      checked={formData.mini}
                      onChange={(e) =>
                        setFormData((s) => ({ ...s, mini: e.target.checked }))
                      }
                      className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                    Mini
                  </label>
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
                    {saving
                      ? "Saving..."
                      : editingItem
                      ? "Update"
                      : "Create"}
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
