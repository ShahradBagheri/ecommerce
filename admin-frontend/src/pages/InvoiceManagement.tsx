import { useState, useEffect, useCallback } from "react";
import PageBreadcrumb from "../components/common/PageBreadCrumb";
import ComponentCard from "../components/common/ComponentCard";
import PageMeta from "../components/common/PageMeta";
import { PencilIcon, TrashBinIcon, CloseLineIcon } from "../icons";
import { apiService, InvoiceResponse, ProductVariantResponse, UnitResponse, OrderResponse } from "../services/apiService";
import FilterableTable, { FilterableTableColumn, FilterableTableRow } from "./Tables/FilterableTable";
import Input from "../components/form/input/InputField";
import Combobox from "../components/form/Combobox";

export interface InvoiceFormData {
  orderId: number | undefined;
  dueDate: string;
  status: "PENDING" | "PAID" | "OVERDUE" | "CANCELLED";
}

export default function InvoiceManagement() {
  const [invoices, setInvoices] = useState<InvoiceResponse[]>([]);
  const [page, setPage] = useState(0);
  const [pageSize] = useState(20);
  const [total, setTotal] = useState(0);
  const [tableData, setTableData] = useState<FilterableTableRow[]>([]);
  const [tableLoading, setTableLoading] = useState(true);
  const [tableError, setTableError] = useState<string | null>(null);
  const [productVariants, setProductVariants] = useState<ProductVariantResponse[]>([]);
  const [units, setUnits] = useState<UnitResponse[]>([]);
  const [orders, setOrders] = useState<OrderResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingInvoice, setEditingInvoice] = useState<InvoiceResponse | null>(null);
  const [formData, setFormData] = useState<InvoiceFormData>({
    orderId: undefined,
    dueDate: "",
    status: "PENDING",
  });
  const [invoiceItems, setInvoiceItems] = useState<{ productVariantId: number | undefined; quantity: number; unitPrice: string }[]>([
    { productVariantId: undefined, quantity: 1, unitPrice: "" },
  ]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadMeta();
  }, []);

  const loadMeta = async () => {
    try {
      setLoading(true);
      const [pv, u, o] = await Promise.all([
        apiService.getProductVariantsByProductStockType("VARIANT"),
        apiService.getUnits(),
        apiService.getOrders(),
      ]);
      setProductVariants(pv);
      setUnits(u);
      setOrders(o);
    } catch (error) {
      console.error("Error loading invoice metadata:", error);
      alert("Failed to load invoice metadata");
    } finally {
      setLoading(false);
    }
  };

  const fetchInvoices = useCallback(async () => {
    try {
      setTableLoading(true);
      setTableError(null);

      const response = await apiService.getInvoices();
      setInvoices(response);
      setTableData(mapInvoicesToRows(response));
      setTotal(response.length);
    } catch (error) {
      console.error("Error fetching invoices:", error);
      setTableError("Failed to load invoices.");
    } finally {
      setTableLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchInvoices();
  }, [fetchInvoices]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.orderId || formData.orderId <= 0 || !formData.dueDate || !formData.status) {
      alert("Please fill in all required fields (Order, Due Date, and Status).");
      return;
    }

    if (invoiceItems.some((item) => !item.productVariantId || item.quantity <= 0 || !item.unitPrice)) {
      alert("Please fill all invoice items with valid product variant, quantity, and unit price.");
      return;
    }

    try {
      setSaving(true);

      const request = {
        orderId: formData.orderId,
        dueDate: formData.dueDate,
        status: formData.status,
        items: invoiceItems.map((item) => ({
          productVariantId: item.productVariantId!,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
        })),
      };

      if (editingInvoice) {
        await apiService.updateInvoice(editingInvoice.id, request);
      } else {
        await apiService.saveInvoice(request);
      }

      await fetchInvoices();
      setShowForm(false);
      setEditingInvoice(null);
      setFormData({
        orderId: undefined,
        dueDate: "",
        status: "PENDING",
      });
      setInvoiceItems([{ productVariantId: undefined, quantity: 1, unitPrice: "" }]);
    } catch (error) {
      console.error("Error saving invoice:", error);
      alert("Failed to save invoice");
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (invoice: InvoiceResponse) => {
    setEditingInvoice(invoice);
    setFormData({

      orderId: invoice.orderId,
      dueDate: invoice.dueDate.split("T")[0],
      status: invoice.status,
    });
    setInvoiceItems(
      invoice.items.map((item) => ({
        productVariantId: item.productVariantId,
        quantity: item.quantity,
        unitPrice: String(item.unitPrice),
      }))
    );
    setShowForm(true);
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Are you sure you want to delete this invoice?")) return;
    try {
      await apiService.deleteInvoice(id);
      await fetchInvoices();
    } catch (error) {
      console.error("Error deleting invoice:", error);
      alert("Failed to delete invoice");
    }
  };

  const handleCancelForm = () => {
    setShowForm(false);
    setEditingInvoice(null);
    setFormData({
      orderId: undefined,
      dueDate: "",
      status: "PENDING",
    });
    setInvoiceItems([{ productVariantId: undefined, quantity: 1, unitPrice: "" }]);
  };

  const handleCancelInvoice = async (id: number) => {
    if (!confirm("Are you sure you want to cancel this invoice?")) return;
    try {
      await apiService.cancelInvoice(id);
      await fetchInvoices();
    } catch (error) {
      console.error("Error canceling invoice:", error);
      alert("Failed to cancel invoice");
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "PENDING":
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200";
      case "PAID":
        return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200";
      case "OVERDUE":
        return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200";
      case "CANCELLED":
        return "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200";
      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200";
    }
  };

  const columns: FilterableTableColumn[] = [
    { key: "id", label: "ID", filterable: false },
    { key: "orderId", label: "Order ID", filterable: false },
    { key: "invoiceDate", label: "Invoice Date", filterable: false },
    { key: "dueDate", label: "Due Date", filterable: false },
    { key: "status", label: "Status", filterable: false },
    { key: "actions", label: "Actions", filterable: false },
  ];

  const mapInvoicesToRows = (invoices: InvoiceResponse[]): FilterableTableRow[] =>
    invoices.map((invoice) => ({
      id: invoice.id,
      orderId: invoice.orderId,
      invoiceDate: new Date(invoice.invoiceDate).toLocaleDateString(),
      dueDate: new Date(invoice.dueDate).toLocaleDateString(),
      status: (
        <span className={`px-2 py-1 rounded text-xs font-medium ${getStatusColor(invoice.status)}`}>
          {invoice.status}
        </span>
      ),
      actions: (
        <div className="flex items-center justify-center gap-2">
          <button onClick={() => handleEdit(invoice)} className="text-blue-600 hover:text-blue-800">
            <PencilIcon />
          </button>
          <button onClick={() => handleCancelInvoice(invoice.id)} className="text-orange-600 hover:text-orange-800">
            <CloseLineIcon />
          </button>
          <button onClick={() => handleDelete(invoice.id)} className="text-red-600 hover:text-red-800">
            <TrashBinIcon />
          </button>
        </div>
      ),
    }));

  return (
    <div>
      <PageMeta title="Invoice Management | Admin Dashboard" description="Manage invoices" />
      <PageBreadcrumb pageTitle="Invoice Management" />

      <div className="space-y-6">
        <ComponentCard title="Invoices">
          <div className="flex justify-between items-center mb-4">
            <p className="text-sm text-gray-500 dark:text-gray-400">Manage customer invoices</p>
            <button onClick={() => setShowForm(true)} className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
              Add Invoice
            </button>
          </div>

          {showForm && (
            <div className="mb-6 p-4 border border-gray-200 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-gray-800">
              <h3 className="text-lg font-medium mb-4 text-gray-900 dark:text-white">{editingInvoice ? "Edit Invoice" : "Add New Invoice"}</h3>
              <form onSubmit={handleSubmit} className="space-y-4">
                <Combobox
                  label="Order"
                  placeholder="Select order"
                  value={formData.orderId}
                  options={orders.map((order) => ({
                    value: order.id,
                    label: `Order ${order.id}`,
                  }))}
                  onChange={(value) => setFormData((s) => ({ ...s, orderId: value as number | undefined }))}
                  required
                />
                <Input
                  label="Due Date"
                  type="date"
                  value={formData.dueDate}
                  onChange={(e) => setFormData((s) => ({ ...s, dueDate: e.target.value }))}
                  required
                />
                <Combobox
                  label="Invoice Status"
                  placeholder="Select status"
                  value={formData.status}
                  options={[
                    { value: "PENDING", label: "Pending" },
                    { value: "PAID", label: "Paid" },
                    { value: "OVERDUE", label: "Overdue" },
                    { value: "CANCELLED", label: "Cancelled" },
                  ]}
                  onChange={(value) => setFormData((s) => ({ ...s, status: value as any }))}
                  required
                />

                <div className="border-t border-gray-300 dark:border-gray-600 pt-4 mt-4">
                  <h4 className="font-semibold text-gray-900 dark:text-white mb-3">Invoice Items</h4>
                  {invoiceItems.map((item, index) => (
                    <div key={index} className="flex gap-3 mb-3">
                      <Combobox
                        label={index === 0 ? "Product Variant" : ""}
                        placeholder="Select variant"
                        value={item.productVariantId}
                        options={productVariants.map((variant) => {
                          const unit = units.find((u) => u.id === variant.unitId);
                          return {
                            value: variant.id,
                            label: `${variant.amount} ${unit?.name || "Unknown Unit"}`,
                            secondary: variant.productName,
                          };
                        })}
                        onChange={(value) => {
                          const newItems = [...invoiceItems];
                          newItems[index].productVariantId = value as number | undefined;
                          setInvoiceItems(newItems);
                        }}
                      />
                      <Input
                        label={index === 0 ? "Quantity" : ""}
                        type="number"
                        step={1}
                        value={item.quantity}
                        onChange={(e) => {
                          const newItems = [...invoiceItems];
                          newItems[index].quantity = Number(e.target.value);
                          setInvoiceItems(newItems);
                        }}
                      />
                      <Input
                        label={index === 0 ? "Unit Price" : ""}
                        type="number"
                        step={0.01}
                        value={item.unitPrice}
                        onChange={(e) => {
                          const newItems = [...invoiceItems];
                          newItems[index].unitPrice = e.target.value;
                          setInvoiceItems(newItems);
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const newItems = invoiceItems.filter((_, i) => i !== index);
                          setInvoiceItems(newItems.length > 0 ? newItems : [{ productVariantId: undefined, quantity: 1, unitPrice: "" }]);
                        }}
                        className="px-3 py-2 text-red-600 hover:text-red-800 hover:bg-red-50 rounded self-end"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => setInvoiceItems([...invoiceItems, { productVariantId: undefined, quantity: 1, unitPrice: "" }])}
                    className="text-sm text-blue-600 hover:text-blue-800 mt-2"
                  >
                    + Add Item
                  </button>
                </div>

                <div className="flex gap-2 pt-4">
                  <button type="submit" disabled={saving} className="px-4 py-2 bg-blue-600 text-white rounded-lg disabled:opacity-50">
                    {saving ? "Saving..." : editingInvoice ? "Update" : "Create"}
                  </button>
                  <button type="button" onClick={handleCancelForm} className="px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600">
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          )}

          {loading ? (
            <div className="text-center py-8">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
              <p className="mt-2 text-gray-500">Loading invoices...</p>
            </div>
          ) : (
            <FilterableTable
              columns={columns}
              data={tableData}
              filters={{}}
              loading={tableLoading}
              error={tableError}
              onFilterChange={() => {}}
              page={page}
              pageSize={pageSize}
              total={total}
              onPageChange={setPage}
            />
          )}
        </ComponentCard>
      </div>
    </div>
  );
}
