import { useState } from "react";

const ShippingAddress = ({ shippingData, setShippingData, savedAddresses = [], onSaveAddress, onRemoveSavedAddress }) => {
  const [label, setLabel] = useState("Home");
  const [saving, setSaving] = useState(false);
  const handleChange = (field) => (e) => {
    setShippingData((prev) => ({
      ...prev,
      [field]: e.target.value,
    }));
  };

  return (
    <div className="bg-white rounded-xl shadow p-6">

      <h2 className="text-2xl font-bold mb-6">
        Shipping Address
      </h2>

      {savedAddresses.length > 0 && (
        <div className="mb-5 text-sm font-medium text-gray-700">
          <label className="block">
            Use a saved address
            <select
            defaultValue=""
            onChange={(event) => {
              const address = savedAddresses.find((item) => item.id === event.target.value);
              if (address) setShippingData(({ ...address, id: undefined, label: undefined }));
            }}
            className="mt-2 w-full rounded-lg border p-3"
          >
            <option value="">Choose an address</option>
            {savedAddresses.map((address) => (
              <option key={address.id} value={address.id}>
                {address.label} — {address.address}, {address.city}
              </option>
            ))}
            </select>
          </label>
          <div className="mt-2 flex flex-wrap gap-2">
            {savedAddresses.map((address) => (
              <button
                key={`remove-${address.id}`}
                type="button"
                onClick={() => onRemoveSavedAddress?.(address.id)}
                className="text-xs text-red-600 underline"
                aria-label={`Remove ${address.label} address`}
              >
                Remove {address.label}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="space-y-5">

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">

          <input
            type="text"
            placeholder="First Name"
            value={shippingData?.firstName || ""}
            onChange={handleChange("firstName")}
            className="border rounded-lg p-3 w-full min-w-0"
          />

          <input
            type="text"
            placeholder="Last Name"
            value={shippingData?.lastName || ""}
            onChange={handleChange("lastName")}
            className="border rounded-lg p-3 w-full min-w-0"
          />

        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">

          <input
            type="email"
            placeholder="Email"
            value={shippingData?.email || ""}
            onChange={handleChange("email")}
            className="border rounded-lg p-3 w-full min-w-0"
          />

          <input
            type="tel"
            placeholder="Phone Number"
            value={shippingData?.phone || ""}
            onChange={handleChange("phone")}
            className="border rounded-lg p-3 w-full min-w-0"
          />

        </div>

        <input
          type="text"
          placeholder="Address"
          value={shippingData?.address || ""}
          onChange={handleChange("address")}
          className="border rounded-lg p-3 w-full min-w-0"
        />

        <input
          type="text"
          placeholder="Apartment, suite, etc. (optional)"
          value={shippingData?.apartment || ""}
          onChange={handleChange("apartment")}
          className="border rounded-lg p-3 w-full min-w-0"
        />

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">

          <input
            type="text"
            placeholder="City"
            value={shippingData?.city || ""}
            onChange={handleChange("city")}
            className="border rounded-lg p-3 w-full min-w-0"
          />

          <input
            type="text"
            placeholder="State"
            value={shippingData?.state || ""}
            onChange={handleChange("state")}
            className="border rounded-lg p-3 w-full min-w-0"
          />

          <input
            type="text"
            placeholder="PIN Code"
            value={shippingData?.pincode || ""}
            onChange={handleChange("pincode")}
            className="border rounded-lg p-3 w-full min-w-0"
          />

        </div>

      </div>

      {onSaveAddress && savedAddresses.length < 10 && (
        <div className="mt-5 flex flex-col gap-3 border-t pt-4 sm:flex-row">
          <input
            value={label}
            onChange={(event) => setLabel(event.target.value)}
            aria-label="Saved address label"
            placeholder="Address label (e.g. Home)"
            className="min-w-0 flex-1 rounded-lg border p-3"
          />
          <button
            type="button"
            disabled={saving}
            onClick={async () => {
              setSaving(true);
              try { await onSaveAddress(label); }
              finally { setSaving(false); }
            }}
            className="rounded-lg border border-[#1c4a70] px-4 py-3 text-sm font-semibold text-[#1c4a70] disabled:opacity-50"
          >
            {saving ? "Saving…" : "Save address"}
          </button>
        </div>
      )}

    </div>
  );
};

export default ShippingAddress;
