import { useState, useRef } from "react";

interface Props {
  orderId: string;
  orderNumber: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
}

// Known E.164 calling codes, longest first, so splitPhone() below always
// matches the real country code (e.g. "254...") rather than a shorter
// coincidental prefix. Not exhaustive of every NANP member sharing "1", but
// covers every code a phone number can actually start with.
const CALLING_CODES = [
  "971", "972", "970", "968", "967", "966", "965", "964", "963", "962", "961", "960",
  "998", "996", "995", "994", "993", "992", "977", "976", "975", "974", "973",
  "886", "880", "856", "855", "853", "852", "850",
  "692", "691", "690", "689", "688", "687", "686", "685", "683", "682", "681", "680", "679", "678", "677", "676", "675", "674", "673", "672", "670",
  "599", "598", "597", "596", "595", "594", "593", "592", "591", "590",
  "509", "508", "507", "506", "505", "504", "503", "502", "501", "500",
  "423", "421", "420",
  "389", "387", "386", "385", "383", "382", "381", "380",
  "379", "378", "377", "376", "375", "374", "373", "372", "371", "370",
  "359", "358", "357", "356", "355", "354", "353", "352", "351", "350",
  "299", "298", "297", "291", "290",
  "269", "268", "267", "266", "265", "264", "263", "262", "261", "260",
  "258", "257", "256", "255", "254", "253", "252", "251", "250",
  "249", "248", "247", "246", "245", "244", "243", "242", "241", "240",
  "239", "238", "237", "236", "235", "234", "233", "232", "231", "230", "229", "228", "227", "226", "225", "224", "223", "222", "221", "220",
  "218", "216", "213", "212", "211",
  "98", "95", "94", "93", "92", "91", "90",
  "86", "84", "82", "81",
  "66", "65", "64", "63", "62", "61", "60",
  "58", "57", "56", "55", "54", "52", "51",
  "49", "48", "47", "46", "45", "44", "43", "41", "40",
  "39", "36", "34", "33", "32", "31", "30",
  "27", "20",
  "7", "1",
];

// Splits a stored phone (any shape -- "+2547...", "2547...", "07...") into
// its country code and the rest, purely so the edit form can show the two
// as separate fields like shopusa.co.ke's own Edit Customer modal. Falls
// back to this site's own market (254) only when nothing recognisable is
// there yet -- the admin can always correct the code box directly, nothing
// here is final until Save. Ported from cosmetics.ke.
function splitPhone(raw: string): { code: string; national: string } {
  const digits = raw.replace(/\D/g, "");
  if (!digits) return { code: "254", national: "" };
  for (const code of CALLING_CODES) {
    if (digits.startsWith(code) && digits.length > code.length) {
      return { code, national: digits.slice(code.length) };
    }
  }
  return { code: "254", national: digits };
}

// Lets an admin correct a customer's name/email/phone on this order after
// the fact (e.g. a mistyped checkout email or phone) -- edits this order's
// own snapshot only, same scope and same backdrop-click-safe pattern as
// AdminSendReceiptModal. Ported from cosmetics.ke.
export default function AdminEditCustomerModal({ orderId, orderNumber, firstName, lastName, email, phone }: Props) {
  const [open, setOpen] = useState(false);
  const mouseDownOnBackdrop = useRef(false);
  const [form, setForm] = useState({ firstName, lastName, email, ...splitPhone(phone) });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  function openModal() {
    setForm({ firstName, lastName, email, ...splitPhone(phone) });
    setError("");
    setOpen(true);
  }

  async function handleSave() {
    setSaving(true);
    setError("");
    try {
      const nationalDigits = form.national.replace(/\D/g, "");
      const codeDigits = form.code.replace(/\D/g, "");
      const res = await fetch(`/api/admin/orders/${orderId}/customer`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstName: form.firstName.trim(),
          lastName: form.lastName.trim(),
          email: form.email.trim(),
          phone: nationalDigits ? `${codeDigits}${nationalDigits}` : null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not save customer details");
      window.location.reload();
    } catch (err: any) {
      setError(err.message);
      setSaving(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={openModal}
        className="text-xs font-medium text-primary hover:underline"
      >
        Edit
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4"
          onMouseDown={(e) => { mouseDownOnBackdrop.current = e.target === e.currentTarget; }}
          onClick={(e) => { if (mouseDownOnBackdrop.current && e.target === e.currentTarget) setOpen(false); }}
        >
          <div className="bg-card border rounded-lg p-6 w-full max-w-sm" onClick={(e) => e.stopPropagation()}>
            <h2 className="font-bold mb-1">Edit customer</h2>
            <p className="text-sm text-muted-foreground mb-4">Order #{orderNumber}</p>

            {error && <p className="text-red-600 dark:text-red-400 text-sm mb-3">{error}</p>}

            <div className="space-y-3 mb-5">
              <div className="flex gap-2">
                <div className="flex-1">
                  <label className="block text-sm font-medium mb-1">First name</label>
                  <input
                    type="text"
                    value={form.firstName}
                    onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                    className="w-full border rounded-md px-3 py-2 text-sm bg-background"
                  />
                </div>
                <div className="flex-1">
                  <label className="block text-sm font-medium mb-1">Last name</label>
                  <input
                    type="text"
                    value={form.lastName}
                    onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                    className="w-full border rounded-md px-3 py-2 text-sm bg-background"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Email</label>
                <input
                  type="email"
                  autoComplete="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="customer@email.com"
                  className="w-full border rounded-md px-3 py-2 text-sm bg-background"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Phone</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    value={`+${form.code}`}
                    onChange={(e) => setForm({ ...form, code: e.target.value.replace(/\D/g, "") })}
                    className="w-16 shrink-0 border rounded-md px-2 py-2 text-sm text-center bg-muted text-muted-foreground"
                  />
                  <input
                    type="tel"
                    value={form.national}
                    onChange={(e) => setForm({ ...form, national: e.target.value.replace(/\D/g, "") })}
                    placeholder="7XXXXXXXX"
                    className="flex-1 border rounded-md px-3 py-2 text-sm bg-background"
                  />
                </div>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="flex-1 bg-muted border shadow-sm rounded-md py-2 text-sm font-semibold hover:bg-muted/70 transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSave}
                disabled={saving || !form.email.trim()}
                className="flex-1 bg-primary text-primary-foreground rounded-md py-2 text-sm font-medium disabled:opacity-50"
              >
                {saving ? "Saving..." : "Save"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
