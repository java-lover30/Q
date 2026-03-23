// src/components/ModifyAppointmentModal.tsx
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Scissors } from "lucide-react";
import type { Appointment } from "../../hooks/useBookingQueries";

interface Service {
  businessId: string | undefined;
  _id: string;
  name: string;
  duration: number;
}

interface Staff {
  _id: string;
  name: string;
  businessId: string | undefined;
}

interface ModifyAppointmentModalProps {
  booking: Appointment;
  businessId: string | undefined;
  allServices: Service[];
  allStaff: Staff[];
  isBusinessOwner: boolean;
  currentUserEmail?: string;
  onClose: () => void;
  onUpdate: (
    bookingId: string,
    data: {
      date: Date | null;
      time: string;
      endTime: string;
      service: string;
      staff: string | undefined;
      customerName: string;
      customerPhone: string;
      customerEmail?: string;
    }
  ) => void;
  onCancel: (bookingId: string) => void;
}

export default function ModifyAppointmentModal({
  booking,
  allServices,
  businessId,
  allStaff,
  isBusinessOwner,
  currentUserEmail,
  onClose,
  onUpdate,
  onCancel,
}: ModifyAppointmentModalProps) {
  // Initialize state from booking
  const [newDate, setNewDate] = useState<Date | null>(new Date(booking.appointmentDate));
  const [newTime, setNewTime] = useState(booking.appointmentStart.slice(11, 16));
  const [newEndTime, setNewEndTime] = useState(
    booking.appointmentEnd ? booking.appointmentEnd.slice(11, 16) : ""
  );
  const [newStaff, setNewStaff] = useState<string | undefined>(booking.employeeId);
  const [formData, setFormData] = useState({
    service: allServices.find((s) => s._id === booking.serviceId)?.name || "",
    customerName: booking.guestInfo?.name || "",
    customerPhone: booking.guestInfo?.phone || "",
    customerEmail: booking.guestInfo?.email || "",
  });

  const currentbussinessID = businessId;

  // Filter staff based on user role
  const filteredStaff = isBusinessOwner
    ? allStaff.filter((s) => s.businessId === currentbussinessID)
    : allStaff.filter((s) => s.businessId === currentbussinessID && s._id === booking.employeeId);

  // Get the staff name for display (for employees)
  const currentStaffName = allStaff.find((s) => s._id === booking.employeeId)?.name || "Staff";

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdate(booking._id, {
      date: newDate,
      time: newTime,
      endTime: newEndTime,
      service: formData.service,
      staff: newStaff,
      customerName: formData.customerName,
      customerPhone: formData.customerPhone,
      customerEmail: formData.customerEmail,
    });
  };

  return (
    <AnimatePresence>
      {/* Dark overlay background */}
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 py-6">
        {/* Modal with scale animation */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl"
        >
          {/* Modal header */}
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h3 className="text-xl font-bold text-slate-900">Edit Appointment</h3>
            </div>
            {/* Close form button */}
            <button
              onClick={onClose}
              className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
            >
              <X size={20} />
            </button>
          </div>

          {/* Booking form */}
          <form className="space-y-4" onSubmit={handleSubmit}>
            {/* 2-column grid: Date and Start Time */}
            <div className="grid grid-cols-2 gap-4">
              {/* Date input */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-500">Date</label>
                <input
                  type="date"
                  value={
                    newDate
                      ? `${newDate.getFullYear()}-${(newDate.getMonth() + 1)
                          .toString()
                          .padStart(2, "0")}-${newDate.getDate().toString().padStart(2, "0")}`
                      : ""
                  }
                  onChange={(e) => {
                    const [year, month, day] = e.target.value.split("-").map(Number);
                    setNewDate(new Date(year, month - 1, day));
                  }}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-800 focus:border-slate-400 focus:outline-none"
                />
              </div>

              {/* Start Time input */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-500">Start Time</label>
                <input
                  type="time"
                  value={newTime}
                  onChange={(e) => setNewTime(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-800 focus:border-slate-400 focus:outline-none"
                />
              </div>
            </div>

            {/* End Time input */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-500">End Time</label>
              <input
                type="time"
                value={newEndTime}
                onChange={(e) => setNewEndTime(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-800 focus:border-slate-400 focus:outline-none"
              />
            </div>

            {/* 2-column grid: Service and Staff */}
            <div className="grid grid-cols-2 gap-4">
              {/* Service dropdown */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-500">Service</label>
                <select
                  value={formData.service}
                  onChange={(e) => setFormData((prev) => ({ ...prev, service: e.target.value }))}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-800 focus:border-slate-400 focus:outline-none"
                >
                  {allServices
                    .filter((s) => s.businessId === currentbussinessID)
                    .map((s) => (
                      <option key={s._id} value={s.name}>
                        {s.name}
                      </option>
                    ))}
                </select>
              </div>

              {/* Staff dropdown */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-500">Staff Member</label>
                <div className="relative">
                  {isBusinessOwner ? (
                    // Business owner can select from all staff
                    <>
                      <select
                        value={newStaff}
                        onChange={(e) => setNewStaff(e.target.value)}
                        className="w-full appearance-none rounded-lg border border-slate-200 px-3 py-2 pl-9 text-sm font-medium text-slate-800 focus:border-slate-400 focus:outline-none"
                      >
                        {filteredStaff.map((s) => (
                          <option key={s._id} value={s._id}>
                            {s.name}
                          </option>
                        ))}
                      </select>
                      {/* Scissors icon on the left */}
                      <Scissors
                        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                        size={16}
                      />
                    </>
                  ) : (
                    // Staff member sees only their own name (read-only)
                    <>
                      <div className="relative w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 pl-9 text-sm font-medium text-slate-800">
                        {currentStaffName}
                      </div>
                      {/* Scissors icon on the left */}
                      <Scissors
                        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                        size={16}
                      />
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* Customer Name */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-500">Customer Name</label>
              <input
                type="text"
                value={formData.customerName}
                onChange={(e) => setFormData((prev) => ({ ...prev, customerName: e.target.value }))}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-800 focus:border-slate-400 focus:outline-none"
              />
            </div>

            {/* 2-column grid: Phone and Email */}
            <div className="grid grid-cols-2 gap-4">
              {/* Phone */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-500">Phone Number</label>
                <input
                  type="tel"
                  value={formData.customerPhone}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      customerPhone: e.target.value.replace(/[^\d\s()\-+]/g, ""),
                    }))
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-800 focus:border-slate-400 focus:outline-none"
                />
              </div>

              {/* Email */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-500">Email</label>
                <input
                  type="email"
                  value={formData.customerEmail}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, customerEmail: e.target.value }))
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-800 focus:border-slate-400 focus:outline-none"
                />
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3 pt-2">
              <button
                type="submit"
                className="flex-1 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-slate-900/20 transition hover:bg-slate-800"
              >
                Save Changes
              </button>
              <button
                type="button"
                onClick={() => onCancel(booking._id)}
                className="flex-1 rounded-xl bg-red-600 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-red-600/20 transition hover:bg-red-700"
              >
                Cancel Appointment
              </button>
            </div>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
