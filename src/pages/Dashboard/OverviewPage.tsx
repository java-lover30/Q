// src/pages/dashboard/OverviewPage.tsx
import { Menu, Users, CalendarCheck2, Clock } from "lucide-react";
import { motion } from "framer-motion";
import { useDashboardLayout } from "./DashboardLayout";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { useBookingProcess } from "../../hooks/useBookingProcess";
import { Link } from "react-router-dom";
import { useState } from "react";
import ModifyAppointmentModal from "../../components/Dashboard/UpdateBookingForm";
import type { Id } from "../../../convex/_generated/dataModel";

const statCards = [
  {
    title: "Total Bookings",
    value: "128",
    trend: "+12% vs last week",
    icon: CalendarCheck2,
    gradient: "from-violet-500 to-purple-600",
    bgGradient: "from-violet-50 to-purple-50",
    shadow: "shadow-violet-200/50",
  },
  {
    title: "Returning Clients",
    value: "64",
    trend: "+8% retention rate",
    icon: Users,
    gradient: "from-emerald-500 to-teal-600",
    bgGradient: "from-emerald-50 to-teal-50",
    shadow: "shadow-emerald-200/50",
  },
  {
    title: "Today's Appointments",
    value: "12",
    trend: "8 confirmed, 4 pending",
    icon: Clock,
    gradient: "from-amber-500 to-orange-600",
    bgGradient: "from-amber-50 to-orange-50",
    shadow: "shadow-amber-200/50",
  },
];

const insights = [
  { label: "Weekly Capacity", value: "72%", progress: "72%" },
  { label: "Customer Satisfaction", value: "4.8 / 5", progress: "88%" },
  { label: "New Leads Converted", value: "41%", progress: "41%" },
];

export default function OverviewPage() {
  const user = useQuery(api.functions.users.getCurrentUser);
  const { isSidebarOpen, setIsSidebarOpen } = useDashboardLayout();
  const toggleSidebar = () => setIsSidebarOpen(!isSidebarOpen);

  const { hydratedAppointmentsForBusiness } = useBookingProcess();

  // Check if user is business owner
  const isBusinessOwner = user?.status === "owner";

  // Fetch all services and staff for the modal
  const allServices = useQuery(
    api.functions.services.getAllServices
  );
  const allStaff = useQuery(
    api.functions.staffs.getAllStaffs
  );

  // Fetch current user's staff profile if they're an employee
  const currentUserStaffProfile = useQuery(
    api.functions.staffs.getStaffByEmail,
    user?.email && user?.status === "employee" ? { email: user.email } : "skip"
  );

  // Filter appointments based on user role
  const visibleAppointments = isBusinessOwner
    ? hydratedAppointmentsForBusiness
    : hydratedAppointmentsForBusiness?.filter(
        (appt) => appt.employeeId === currentUserStaffProfile?._id
      );

  // Mutations for updating and canceling appointments
  const updateAppointmentMutation = useMutation(api.functions.appointments.updateAppointment);
  const cancelAppointmentMutation = useMutation(api.functions.appointments.deleteAppointment);

  // Modal state
  const [selectedBooking, setSelectedBooking] = useState<any | null>(null);

  // Handler: Update appointment
  const handleUpdateBooking = async (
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
  ) => {
    if (!selectedBooking) return;

    try {
      // Find service and staff IDs
      const updatedService = allServices?.find((s) => s.serviceName === data.service);
      const updatedStaff = allStaff?.find((s) => s._id === data.staff);

      if (!updatedService || !updatedStaff) {
        console.error("Service or staff not found!");
        return;
      }

      // Build ISO strings for start and end times
      const newStart = data.date && data.time
        ? new Date(`${data.date.toISOString().split("T")[0]}T${data.time}`).toISOString()
        : selectedBooking.appointmentStart;

      const newEnd = data.date && data.endTime
        ? new Date(`${data.date.toISOString().split("T")[0]}T${data.endTime}`).toISOString()
        : selectedBooking.appointmentEnd;

      // Update appointment in database
      await updateAppointmentMutation({
        id: bookingId as Id<"appointments">,
        appointmentDate: data.date?.toISOString().split("T")[0] ?? selectedBooking.appointmentDate,
        appointmentStart: newStart,
        appointmentEnd: newEnd,
        serviceId: updatedService._id as Id<"services">,
        employeeId: updatedStaff._id as Id<"staff">,
        guestInfo: {
          name: data.customerName ?? selectedBooking.guestInfo?.name ?? "Guest",
          phone: data.customerPhone ?? selectedBooking.guestInfo?.phone ?? "",
          email: data.customerEmail ?? selectedBooking.guestInfo?.email ?? "",
        },
      });

      // Close modal
      setSelectedBooking(null);
    } catch (err) {
      console.error("Failed to update booking:", err);
    }
  };

  // Handler: Cancel appointment
  const handleCancelBooking = async (bookingId: string) => {
    try {
      await cancelAppointmentMutation({ id: bookingId as Id<"appointments"> });
      setSelectedBooking(null);
    } catch (err) {
      console.error("Failed to cancel booking:", err);
    }
  };

  // Convert ISO string to "YYYY-MM-DDTHH:mm" format for input
  function toLocalDateTimeString(dateString: string | Date) {
    const d = new Date(dateString);
    const pad = (n: number) => n.toString().padStart(2, "0");

    const yyyy = d.getFullYear();
    const mm = pad(d.getMonth() + 1);
    const dd = pad(d.getDate());
    const hh = pad(d.getHours());
    const min = pad(d.getMinutes());

    return `${yyyy}-${mm}-${dd}T${hh}:${min}`;
  }

  // Map services and staff for modal
  const mappedServices = (allServices ?? []).map((s) => ({
    businessId: s.businessId,
    _id: s._id,
    name: s.serviceName,
    duration: 0,
  }));

  const mappedStaff = (allStaff ?? []).map((s) => ({
    _id: s._id,
    name: s.name,
    businessId: s.businessId,
  }));

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
      {/* HEADER */}
      <header className="bg-white/90 backdrop-blur-xl border-b border-skyBlue h-16 flex items-center justify-between px-6 shrink-0 shadow-sm">
        <div className="flex items-center gap-4">
          <button
            onClick={toggleSidebar}
            className="p-2 hover:bg-[#f0f8fb] rounded-xl transition-all hover:shadow-sm"
            title="Toggle Sidebar"
          >
            <Menu size={24} className="text-prussianBlue" />
          </button>
          <div>
            <h1 className="text-xl font-bold text-slate-900 bg-clip-text">
              Welcome back, {user?.name}
            </h1>
            <p className="text-sm text-prussianBlue/70">
              Here's a quick glance at today's schedule and performance.
            </p>
          </div>
        </div>
      </header>

      {/* MAIN */}
      <main className="flex-1 overflow-y-auto px-6 py-6 space-y-6 bg-linear-to-br from-[#f0f8fb] via-[#fef9f3] to-[#f5f5f0]">
        {/* STAT CARDS */}
        <section className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {statCards.map((card, index) => {
            const Icon = card.icon;
            return (
              <motion.div
                key={card.title}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.05 * index }}
                whileHover={{ y: -4, transition: { duration: 0.2 } }}
                className={`relative overflow-hidden bg-white backdrop-blur-sm rounded-2xl p-6 shadow-lg ${card.shadow} border border-skyBlue hover:border-blueGreen hover:shadow-xl transition-all`}
              >
                <div
                  className={`absolute top-0 right-0 w-40 h-40 bg-linear-to-br ${card.bgGradient} rounded-full blur-3xl opacity-30 -mr-20 -mt-20`}
                />
                <div className="relative z-10">
                  <div
                    className={`w-14 h-14 rounded-2xl bg-linear-to-br ${card.gradient} flex items-center justify-center text-white mb-4 shadow-lg shadow-violet-500/20`}
                  >
                    <Icon size={24} strokeWidth={2.5} />
                  </div>
                  <h3 className="text-xs font-bold text-prussianBlue/60 uppercase tracking-wider mb-1">
                    {card.title}
                  </h3>
                  <p className="text-4xl font-bold text-prussianBlue mt-2">{card.value}</p>
                  <p
                    className={`text-sm font-semibold mt-3 bg-linear-to-r ${card.gradient} bg-clip-text text-transparent`}
                  >
                    {card.trend}
                  </p>
                </div>
              </motion.div>
            );
          })}
        </section>

        {/* UPCOMING APPOINTMENTS */}
        <section className="grid gap-6 xl:grid-cols-3">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-white backdrop-blur-sm rounded-3xl shadow-lg border border-skyBlue xl:col-span-2 overflow-hidden"
          >
            <div className="flex items-center justify-between px-6 py-5 border-b border-skyBlue bg-[#f0f8fb]">
              <div>
                <h2 className="text-lg font-bold text-prussianBlue">
                  Upcoming appointments
                </h2>
                <p className="text-sm text-prussianBlue/70">
                  Stay ahead with a quick view of the next sessions.
                </p>
              </div>
              <Link
                to="/dashboard/calendar"
                className="text-sm font-semibold text-blueGreen hover:text-skyBlue transition-colors"
              >
                View calendar
              </Link>
            </div>
            <ul className="divide-y divide-skyBlue/30">
              {visibleAppointments?.map((booking, idx) => (
                <motion.li
                  key={booking.customerId}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.3 + idx * 0.1 }}
                  className="px-6 py-5 flex items-center gap-4 hover:bg-[#f0f8fb] transition-colors"
                >
                  <div className="w-16 h-16 rounded-2xl bg-linear-to-br from-skyBlue/30 to-blueGreen/20 border border-blueGreen flex items-center justify-center text-blueGreen font-bold shadow-sm whitespace-nowrap text-center">
                    {booking.displayTime.format("HH:mm")}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-prussianBlue truncate">
                      {booking.customerName}
                    </p>
                    <p className="text-sm text-prussianBlue/80">{booking.serviceName}</p>
                    <p className="text-sm text-prussianBlue/80">{booking.displayDate}</p>
                    <p className="text-xs text-prussianBlue/60 mt-1">
                      Staff:{" "}
                      <span className="text-prussianBlue font-medium">
                        {booking.staffName}
                      </span>
                    </p>
                  </div>
                  <div>
                    <button
                      className="px-3 py-1 text-xs font-semibold rounded bg-blueGreen text-white hover:bg-skyBlue transition-colors"
                      onClick={() => setSelectedBooking(booking)}
                    >
                      Modify
                    </button>
                  </div>
                </motion.li>
              ))}
            </ul>
          </motion.div>

          {/* BUSINESS INSIGHTS */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25 }}
            className="bg-white backdrop-blur-sm rounded-3xl shadow-lg border border-skyBlue p-6 flex flex-col gap-5"
          >
            <div>
              <h2 className="text-lg font-bold text-prussianBlue">Business insights</h2>
              <p className="text-sm text-prussianBlue/70">
                Track how your business is performing this week.
              </p>
            </div>
            <div className="space-y-5">
              {insights.map((item, index) => (
                <motion.div
                  key={item.label}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.35 + index * 0.1 }}
                >
                  <div className="flex justify-between text-sm font-bold text-prussianBlue mb-2">
                    <span>{item.label}</span>
                    <span className="text-blueGreen">{item.value}</span>
                  </div>
                  <div className="h-3 rounded-full bg-[#f0f8fb] overflow-hidden shadow-inner border border-skyBlue">
                    <motion.div
                      className="h-full bg-linear-to-r from-blueGreen via-skyBlue to-blueGreen rounded-full shadow-lg shadow-blueGreen/30"
                      initial={{ width: 0 }}
                      animate={{ width: item.progress }}
                      transition={{
                        duration: 1,
                        delay: 0.4 + index * 0.1,
                        ease: "easeOut",
                      }}
                    />
                  </div>
                </motion.div>
              ))}
            </div>
            <div className="rounded-2xl bg-linear-to-br from-skyBlue/10 to-blueGreen/10 border border-blueGreen p-5 shadow-sm">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-linear-to-br from-blueGreen to-skyBlue flex items-center justify-center text-white font-bold text-sm shrink-0 shadow-lg">
                  💡
                </div>
                <div>
                  <p className="text-xs font-bold text-blueGreen mb-1">Tip of the day</p>
                  <p className="text-sm text-prussianBlue leading-relaxed">
                    Encourage repeat bookings by sending thank-you notes within
                    24 hours. Clients who hear back quickly are 30% more likely
                    to rebook.
                  </p>
                </div>
              </div>
            </div>
          </motion.div>
        </section>
      </main>

      {/* MODIFY APPOINTMENT MODAL */}
      {selectedBooking && (
        <ModifyAppointmentModal
          booking={{
            ...selectedBooking,
            // Convert appointmentStart to local datetime string for the modal
            appointmentStart: toLocalDateTimeString(selectedBooking.appointmentStart),
            appointmentEnd: toLocalDateTimeString(selectedBooking.appointmentEnd),
          }}
          allServices={mappedServices}
          allStaff={mappedStaff}
          businessId={selectedBooking.businessId}
          isBusinessOwner={isBusinessOwner}
          currentUserEmail={user?.email}
          onClose={() => setSelectedBooking(null)}
          onUpdate={handleUpdateBooking}
          onCancel={handleCancelBooking}
        />
      )}
    </div>
  );
}
