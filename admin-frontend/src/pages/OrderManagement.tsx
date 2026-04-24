import { useState, useEffect, useCallback } from "react";
import PageBreadcrumb from "../components/common/PageBreadCrumb";
import ComponentCard from "../components/common/ComponentCard";
import PageMeta from "../components/common/PageMeta";
import { PencilIcon, TrashBinIcon, CloseLineIcon, ArrowRightIcon } from "../icons";
import { apiService, OrderResponse, ProductVariantResponse, UnitResponse } from "../services/apiService";
import FilterableTable, { FilterableTableColumn, FilterableTableRow } from "./Tables/FilterableTable";
import Input from "../components/form/input/InputField";
import Combobox from "../components/form/Combobox";

export interface OrderFormData {
  status: "PENDING" | "CONFIRMED" | "SHIPPED" | "DELIVERED" | "CANCELLED";
}

export default function OrderManagement() {
  const [orders, setOrders] = useState<OrderResponse[]>([]);
  const [page, setPage] = useState(0);
  const [pageSize] = useState(20);
  const [total, setTotal] = useState(0);
  const [tableData, setTableData] = useState<FilterableTableRow[]>([]);
  const [tableLoading, setTableLoading] = useState(true);
  const [tableError, setTableError] = useState<string | null>(null);
  const [productVariants, setProductVariants] = useState<ProductVariantResponse[]>([]);
  const [units, setUnits] = useState<UnitResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingOrder, setEditingOrder] = useState<OrderResponse | null>(null);
  const [formData, setFormData] = useState<OrderFormData>({
    status: "PENDING",
  });
  const [orderItems, setOrderItems] = useState<{ productVariantId: number | undefined; quantity: number; unitPrice: string }[]>([
    { productVariantId: undefined, quantity: 1, unitPrice: "" },
  ]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadMeta();
  }, []);

  const loadMeta = async () => {
    try {
      setLoading(true);
      const [pv, u] = await Promise.all([
        apiService.getProductVariantsByProductStockType("VARIANT"),
        apiService.getUnits(),
      ]);
      setProductVariants(pv);
      setUnits(u);
    } catch (error) {
      console.error("Error loading order metadata:", error);
      alert("Failed to load order metadata");
    } finally {
      setLoading(false);
    }
  };

  const fetchOrders = useCallback(async () => {
    try {
      setTableLoading(true);
      setTableError(null);

      const response = await apiService.getOrders();
      setOrders(response);
      setTableData(mapOrdersToRows(response));
      setTotal(response.length);
    } catch (error) {
      console.error("Error fetching orders:", error);
      setTableError("Failed to load orders.");
    } finally {
      setTableLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.status) {
      alert("Please fill in all required fields (Status).");
      return;
    }

    if (orderItems.some((item) => !item.productVariantId || item.quantity <= 0 || !item.unitPrice)) {
      alert("Please fill all order items with valid product variant, quantity, and unit price.");
      return;
    }

    try {
      setSaving(true);

      const request = {
        status: formData.status,
        items: orderItems.map((item) => ({
          productVariantId: item.productVariantId!,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
        })),
      };

      if (editingOrder) {
        await apiService.updateOrder(editingOrder.id, request);
      } else {
        await apiService.saveOrder(request);
      }

      await fetchOrders();
      setShowForm(false);
      setEditingOrder(null);
      setFormData({
        status: "PENDING",
      });
      setOrderItems([{ productVariantId: undefined, quantity: 1, unitPrice: "" }]);
    } catch (error) {
      console.error("Error saving order:", error);
      alert("Failed to save order");
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (order: OrderResponse) => {
    setEditingOrder(order);
    setFormData({
      status: order.status,
    });
    setOrderItems(
      order.items.map((item) => ({
        productVariantId: item.productVariantId,
        quantity: item.quantity,
        unitPrice: String(item.unitPrice),
      }))
    );
    setShowForm(true);
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Are you sure you want to delete this order?")) return;
    try {
      await apiService.deleteOrder(id);
      await fetchOrders();
    } catch (error) {
      console.error("Error deleting order:", error);
      alert("Failed to delete order");
    }
  };

  const handleCancelForm = () => {
    setShowForm(false);
    setEditingOrder(null);
    setFormData({
      status: "PENDING",
    });
    setOrderItems([{ productVariantId: undefined, quantity: 1, unitPrice: "" }]);
  };

  const handleCancelOrder = async (id: number) => {
    if (!confirm("Are you sure you want to cancel this order?")) return;
    try {
      await apiService.cancelOrder(id);
      await fetchOrders();
    } catch (error) {
      console.error("Error canceling order:", error);
      alert("Failed to cancel order");
    }
  };

  const handleNextStatus = async (id: number) => {
    if (!confirm("Are you sure you want to advance this order to the next status?")) return;
    try {
      await apiService.nextOrderStatus(id);
      await fetchOrders();
    } catch (error) {
      console.error("Error advancing order status:", error);
      alert("Failed to advance order status");
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "PENDING":
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200";
      case "CONFIRMED":
        return "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200";
      case "SHIPPED":
        return "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200";
      case "DELIVERED":
        return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200";
      case "CANCELLED":
        return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200";
      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200";
    }
  };

  const columns: FilterableTableColumn[] = [
    { key: "id", label: "ID", filterable: false },
    { key: "orderDate", label: "Order Date", filterable: false },
    { key: "status", label: "Status", filterable: false },
    { key: "actions", label: "Actions", filterable: false },
  ];

  const mapOrdersToRows = (orders: OrderResponse[]): FilterableTableRow[] =>
    orders.map((order) => ({
      id: order.id,
      orderDate: new Date(order.orderDate).toLocaleDateString(),
      status: (
        <span className={`px-2 py-1 rounded text-xs font-medium ${getStatusColor(order.status)}`}>
          {order.status}
        </span>
      ),
      actions: (
        <div className="flex items-center justify-center gap-2">
          <button onClick={() => handleEdit(order)} className="text-blue-600 hover:text-blue-800">
            <PencilIcon />
          </button>
          <button onClick={() => handleNextStatus(order.id)} className="text-green-600 hover:text-green-800">
            <ArrowRightIcon />
          </button>
          <button onClick={() => handleCancelOrder(order.id)} className="text-orange-600 hover:text-orange-800">
            <CloseLineIcon />
          </button>
          <button onClick={() => handleDelete(order.id)} className="text-red-600 hover:text-red-800">
            <TrashBinIcon />
          </button>
        </div>
      ),
    }));

  return (
    <div>
      <PageMeta title="Order Management | Admin Dashboard" description="Manage orders" />
      <PageBreadcrumb pageTitle="Order Management" />

      <div className="space-y-6">
        <ComponentCard title="Orders">
          <div className="flex justify-between items-center mb-4">
            <p className="text-sm text-gray-500 dark:text-gray-400">Manage customer orders</p>
            <button onClick={() => setShowForm(true)} className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
              Add Order
            </button>
          </div>

          {showForm && (
            <div className="mb-6 p-4 border border-gray-200 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-gray-800">
              <h3 className="text-lg font-medium mb-4 text-gray-900 dark:text-white">{editingOrder ? "Edit Order" : "Add New Order"}</h3>
              <form onSubmit={handleSubmit} className="space-y-4">
                <Combobox
                  label="Order Status"
                  placeholder="Select status"
                  value={formData.status}
                  options={[
                    { value: "PENDING", label: "Pending" },
                    { value: "CONFIRMED", label: "Confirmed" },
                    { value: "SHIPPED", label: "Shipped" },
                    { value: "DELIVERED", label: "Delivered" },
                    { value: "CANCELLED", label: "Cancelled" },
                  ]}
                  onChange={(value) => setFormData((s) => ({ ...s, status: value as any }))}
                  required
                />

                <div className="border-t border-gray-300 dark:border-gray-600 pt-4 mt-4">
                  <h4 className="font-semibold text-gray-900 dark:text-white mb-3">Order Items</h4>
                  {orderItems.map((item, index) => (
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
                          const newItems = [...orderItems];
                          newItems[index].productVariantId = value as number | undefined;
                          setOrderItems(newItems);
                        }}
                      />
                      <Input
                        label={index === 0 ? "Quantity" : ""}
                        type="number"
                        step={1}
                        value={item.quantity}
                        onChange={(e) => {
                          const newItems = [...orderItems];
                          newItems[index].quantity = Number(e.target.value);
                          setOrderItems(newItems);
                        }}
                      />
                      <Input
                        label={index === 0 ? "Unit Price" : ""}
                        type="number"
                        step={0.01}
                        value={item.unitPrice}
                        onChange={(e) => {
                          const newItems = [...orderItems];
                          newItems[index].unitPrice = e.target.value;
                          setOrderItems(newItems);
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const newItems = orderItems.filter((_, i) => i !== index);
                          setOrderItems(newItems.length > 0 ? newItems : [{ productVariantId: undefined, quantity: 1, unitPrice: "" }]);
                        }}
                        className="px-3 py-2 text-red-600 hover:text-red-800 hover:bg-red-50 rounded self-end"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => setOrderItems([...orderItems, { productVariantId: undefined, quantity: 1, unitPrice: "" }])}
                    className="text-sm text-blue-600 hover:text-blue-800 mt-2"
                  >
                    + Add Item
                  </button>
                </div>

                <div className="flex gap-2 pt-4">
                  <button type="submit" disabled={saving} className="px-4 py-2 bg-blue-600 text-white rounded-lg disabled:opacity-50">
                    {saving ? "Saving..." : editingOrder ? "Update" : "Create"}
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
              <p className="mt-2 text-gray-500">Loading orders...</p>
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
