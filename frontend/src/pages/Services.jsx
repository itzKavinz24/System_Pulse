import socket from "../services/socket";
import { useState, useEffect, useCallback } from "react";

import {
    Server,
    RefreshCw,
    Activity,
    Plus,
    X,
    Pencil,
    Trash2,
    Zap
} from "lucide-react";

import {
    getServices,
    createService,
    updateService,
    deleteService
} from "../services/serviceApi";

import {
    getLatestServiceChecks,
    runManualHealthCheck
} from "../services/monitoringApi";

const INITIAL_FORM_DATA = {
    name: "",
    health_url: "",
    interval_seconds: 60,
    timeout_seconds: 5
};

function Services() {

    // Service and monitoring data
    const [services, setServices] = useState([]);
    const [monitoring, setMonitoring] = useState([]);

    // Loading and error states
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    // Form states
    const [showForm, setShowForm] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [formError, setFormError] = useState("");
    const [successMessage, setSuccessMessage] = useState("");
    const [editingService, setEditingService] = useState(null);

    // Delete states
    const [deletingService, setDeletingService] = useState(null);
    const [deleting, setDeleting] = useState(false);

    // Manual health check state
    const [checkingServiceId, setCheckingServiceId] = useState(null);

    // Form input values
    const [formData, setFormData] = useState(INITIAL_FORM_DATA);

    // Fetch services and monitoring data
    const fetchServicesData = useCallback(async () => {

        try {
            setLoading(true);
            setError("");

            const [serviceData, monitoringData] = await Promise.all([
                getServices(),
                getLatestServiceChecks()
            ]);

            setServices(serviceData);
            setMonitoring(monitoringData);

        } catch (err) {
            console.error("Services fetching failed:", err);

            setError(
                err.response?.data?.message ||
                "Unable to load services."
            );

        } finally {
            setLoading(false);
        }

    }, []);

    // Fetch data when component loads
    useEffect(() => {
        fetchServicesData();
    }, [fetchServicesData]);

// Listen for real-time service status changes
useEffect(() => {

    const handleServiceStatusChange = (data) => {

        console.log("Real-time service update:", data);

        setMonitoring((prevMonitoring) => {

            const existingIndex = prevMonitoring.findIndex(
                (item) => item.service_id === data.service_id
            );

            const updatedCheck = {
                service_id: data.service_id,
                status: data.status,
                status_code: data.status_code,
                response_time_ms: data.response_time_ms,
                error_message: data.error_message ?? null,
                checked_at: data.checked_at
            };

            // Update existing monitoring record
            if (existingIndex !== -1) {
                return prevMonitoring.map((item, index) =>
                    index === existingIndex
                        ? { ...item, ...updatedCheck }
                        : item
                );
            }

            // Add record if no previous monitoring data exists
            return [updatedCheck, ...prevMonitoring];
        });
    };

    socket.on(
        "service_status_changed",
        handleServiceStatusChange
    );

    // Remove listener when component unmounts
    return () => {
        socket.off(
            "service_status_changed",
            handleServiceStatusChange
        );
    };

}, []);


    // Handle form input changes
    const handleChange = (event) => {

        const { name, value } = event.target;

        setFormData((prev) => ({
            ...prev,
            [name]: value
        }));

    };

    // Open form for adding a service
    const handleAdd = () => {

        setEditingService(null);
        setFormData(INITIAL_FORM_DATA);
        setFormError("");
        setSuccessMessage("");
        setShowForm(true);

    };

    // Open form for editing a service
    const handleEdit = (service) => {

        setEditingService(service);

        setFormData({
            name: service.name,
            health_url: service.health_url,
            interval_seconds: service.interval_seconds,
            timeout_seconds: service.timeout_seconds
        });

        setFormError("");
        setSuccessMessage("");
        setShowForm(true);

    };

    // Close form and reset its state
    const handleCancel = () => {

        setShowForm(false);
        setEditingService(null);
        setFormData(INITIAL_FORM_DATA);
        setFormError("");

    };

    // Submit new or updated service
    const handleSubmit = async (event) => {

        event.preventDefault();

        setFormError("");
        setSuccessMessage("");

        const interval = Number(formData.interval_seconds);
        const timeout = Number(formData.timeout_seconds);

        // Validate service name
        if (!formData.name.trim()) {
            setFormError("Service name is required.");
            return;
        }

        // Validate URL
        let parsedUrl;

        try {
            parsedUrl = new URL(formData.health_url);
        } catch {
            setFormError("Enter a valid health URL.");
            return;
        }

        if (!["http:", "https:"].includes(parsedUrl.protocol)) {
            setFormError("Health URL must use HTTP or HTTPS.");
            return;
        }

        // Validate check interval
        if (!Number.isInteger(interval) || interval < 1) {
            setFormError("Check interval must be a positive whole number.");
            return;
        }

        // Validate timeout
        if (!Number.isInteger(timeout) || timeout < 1) {
            setFormError("Timeout must be a positive whole number.");
            return;
        }

        if (timeout > interval) {
            setFormError("Timeout cannot exceed the check interval.");
            return;
        }

        try {

            setSubmitting(true);

            // User ID is obtained from JWT in backend
            const serviceData = {
                name: formData.name.trim(),
                health_url: formData.health_url.trim(),
                interval_seconds: interval,
                timeout_seconds: timeout
            };

            if (editingService) {

                await updateService(editingService.id, serviceData);

                setSuccessMessage("Service updated successfully!");

            } else {

                await createService(serviceData);

                setSuccessMessage("Service registered successfully!");

            }

            setFormData(INITIAL_FORM_DATA);
            setEditingService(null);
            setShowForm(false);

            await fetchServicesData();

        } catch (err) {

            console.error("Service operation failed:", err);

            setFormError(
                err.response?.data?.message ||
                "Unable to save service. Please try again."
            );

        } finally {
            setSubmitting(false);
        }

    };

    // Delete selected service
    const handleDelete = async () => {

        if (!deletingService) return;

        try {

            setDeleting(true);
            setError("");

            const deletedName = deletingService.name;

            await deleteService(deletingService.id);

            setDeletingService(null);

            setSuccessMessage(
                `${deletedName} deleted successfully!`
            );

            await fetchServicesData();

        } catch (err) {

            console.error("Service deletion failed:", err);

            setError(
                err.response?.data?.message ||
                "Unable to delete service. Please try again."
            );

        } finally {
            setDeleting(false);
        }

    };

    // Trigger an immediate health check
    const handleManualCheck = async (service) => {

        try {

            setCheckingServiceId(service.id);
            setError("");
            setSuccessMessage("");

            await runManualHealthCheck(service.id);

            setSuccessMessage(
                `Health check completed for ${service.name}.`
            );

            await fetchServicesData();

        } catch (err) {

            console.error("Manual health check failed:", err);

            setError(
                err.response?.data?.message ||
                `Unable to check ${service.name}. Please try again.`
            );

        } finally {
            setCheckingServiceId(null);
        }

    };

    // Find latest monitoring status
    const getServiceStatus = (service) => {

        if (!service.is_active) {
            return {
                label: "Inactive",
                color: "text-slate-400",
                responseTime: null
            };
        }

        const latestCheck = monitoring.find(
            check => check.service_id === service.id
        );

        if (!latestCheck || !latestCheck.status) {
            return {
                label: "Unknown",
                color: "text-yellow-400",
                responseTime: null
            };
        }

        return {
            label: latestCheck.status,
            color: latestCheck.status === "UP"
                ? "text-green-400"
                : "text-red-400",
            responseTime: latestCheck.response_time_ms
        };

    };

    return (

        <div className="space-y-8">

            {/* Page heading */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">

                <div>
                    <h2 className="text-2xl font-bold text-white">
                        Services
                    </h2>

                    <p className="mt-2 text-slate-400">
                        Manage and monitor registered services.
                    </p>
                </div>

                <div className="flex gap-3">

                    <button
                        onClick={fetchServicesData}
                        disabled={loading}
                        className="flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-700 text-slate-300 hover:bg-slate-800 disabled:opacity-50"
                    >
                        <RefreshCw size={16} />
                        Refresh
                    </button>

                    <button
                        onClick={handleAdd}
                        className="flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-500"
                    >
                        <Plus size={16} />
                        Add Service
                    </button>

                </div>
            </div>

            {/* Success message */}
            {successMessage && (
                <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-4 text-green-400">
                    {successMessage}
                </div>
            )}

            {/* Add / Edit Service Form */}
            {showForm && (
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">

                    <div className="flex justify-between items-center mb-6">

                        <h3 className="text-lg font-semibold text-white">
                            {editingService
                                ? "Edit Service"
                                : "Register New Service"}
                        </h3>

                        <button
                            type="button"
                            onClick={handleCancel}
                            disabled={submitting}
                            className="text-slate-400 hover:text-white disabled:opacity-50"
                        >
                            <X size={20} />
                        </button>

                    </div>

                    <form onSubmit={handleSubmit} className="space-y-5">

                        {/* Service Name */}
                        <div>
                            <label className="block text-sm text-slate-300 mb-2">
                                Service Name
                            </label>

                            <input
                                type="text"
                                name="name"
                                value={formData.name}
                                onChange={handleChange}
                                placeholder="Example: Payment Service"
                                maxLength={150}
                                required
                                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-4 py-3 text-white outline-none focus:border-blue-500"
                            />
                        </div>

                        {/* Health URL */}
                        <div>
                            <label className="block text-sm text-slate-300 mb-2">
                                Health Check URL
                            </label>

                            <input
                                type="url"
                                name="health_url"
                                value={formData.health_url}
                                onChange={handleChange}
                                placeholder="https://example.com/health"
                                required
                                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-4 py-3 text-white outline-none focus:border-blue-500"
                            />
                        </div>

                        {/* Interval and Timeout */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">

                            <div>
                                <label className="block text-sm text-slate-300 mb-2">
                                    Check Interval (seconds)
                                </label>

                                <input
                                    type="number"
                                    name="interval_seconds"
                                    min="1"
                                    step="1"
                                    value={formData.interval_seconds}
                                    onChange={handleChange}
                                    required
                                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-4 py-3 text-white outline-none focus:border-blue-500"
                                />
                            </div>

                            <div>
                                <label className="block text-sm text-slate-300 mb-2">
                                    Timeout (seconds)
                                </label>

                                <input
                                    type="number"
                                    name="timeout_seconds"
                                    min="1"
                                    step="1"
                                    value={formData.timeout_seconds}
                                    onChange={handleChange}
                                    required
                                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-4 py-3 text-white outline-none focus:border-blue-500"
                                />
                            </div>

                        </div>

                        {/* Form error */}
                        {formError && (
                            <p className="text-sm text-red-400">
                                {formError}
                            </p>
                        )}

                        {/* Form buttons */}
                        <div className="flex justify-end gap-3">

                            <button
                                type="button"
                                onClick={handleCancel}
                                disabled={submitting}
                                className="px-4 py-2 rounded-lg border border-slate-700 text-slate-300 hover:bg-slate-800 disabled:opacity-50"
                            >
                                Cancel
                            </button>

                            <button
                                type="submit"
                                disabled={submitting}
                                className="px-5 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-500 disabled:opacity-50"
                            >
                                {submitting
                                    ? "Saving..."
                                    : editingService
                                        ? "Update Service"
                                        : "Register Service"}
                            </button>

                        </div>

                    </form>
                </div>
            )}

            {/* Registered Service Count */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">

                <div className="flex items-center gap-3">

                    <Server className="text-blue-400" size={24} />

                    <div>
                        <p className="text-sm text-slate-400">
                            Registered Services
                        </p>

                        <p className="text-2xl font-bold text-white">
                            {loading ? "..." : services.length}
                        </p>
                    </div>

                </div>
            </div>

            {/* Loading */}
            {loading && (
                <p className="text-slate-400 py-8">
                    Loading services...
                </p>
            )}

            {/* Error */}
            {!loading && error && (
                <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4 text-red-400">
                    {error}
                </div>
            )}

            {/* Empty state */}
            {!loading && !error && services.length === 0 && (
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-10 text-center">

                    <Server className="mx-auto text-slate-500 mb-3" size={32} />

                    <p className="text-white font-medium">
                        No services registered
                    </p>

                    <p className="text-sm text-slate-400 mt-2">
                        Register a service to start monitoring it.
                    </p>

                </div>
            )}

            {/* Services list */}
            {!loading && !error && services.length > 0 && (
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">

                    <h3 className="text-lg font-semibold text-white mb-5">
                        All Services
                    </h3>

                    <div className="space-y-3">

                        {services.map(service => {

                            const status = getServiceStatus(service);

                            return (
                                <div
                                    key={service.id}
                                    className="border border-slate-800 rounded-lg p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4"
                                >

                                    <div className="min-w-0">

                                        <div className="flex items-center gap-2">

                                            <Activity
                                                size={17}
                                                className="text-blue-400"
                                            />

                                            <p className="text-white font-medium">
                                                {service.name}
                                            </p>

                                        </div>

                                        <p className="text-xs text-slate-500 mt-2 break-all">
                                            {service.health_url}
                                        </p>

                                        <p className="text-xs text-slate-500 mt-2">
                                            Check interval: {service.interval_seconds}s
                                            {" · "}
                                            Timeout: {service.timeout_seconds}s
                                        </p>

                                    </div>

                                    {/* Status and action buttons */}
                                    <div className="flex flex-wrap items-center gap-3">

                                        <div className="sm:text-right min-w-16">

                                            <p className={`text-sm font-semibold ${status.color}`}>
                                                {status.label}
                                            </p>

                                            {status.responseTime !== null && (
                                                <p className="text-xs text-slate-500 mt-1">
                                                    {status.responseTime} ms
                                                </p>
                                            )}

                                        </div>

                                        {/* Manual Health Check */}
                                        <button
                                            type="button"
                                            onClick={() => handleManualCheck(service)}
                                            disabled={
                                                checkingServiceId === service.id ||
                                                !service.is_active
                                            }
                                            className="flex items-center gap-2 px-3 py-2 rounded-lg border border-blue-500/30 text-blue-400 hover:bg-blue-500/10 disabled:opacity-50 disabled:cursor-not-allowed"
                                        >
                                            <Zap size={14} />
                                            {checkingServiceId === service.id
                                                ? "Checking..."
                                                : "Check Now"}
                                        </button>

                                        {/* Edit button */}
                                        <button
                                            type="button"
                                            onClick={() => handleEdit(service)}
                                            className="flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-700 text-slate-300 hover:bg-slate-800"
                                        >
                                            <Pencil size={14} />
                                            Edit
                                        </button>

                                        {/* Delete button */}
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setDeletingService(service);
                                                setError("");
                                                setSuccessMessage("");
                                            }}
                                            className="flex items-center gap-2 px-3 py-2 rounded-lg border border-red-500/30 text-red-400 hover:bg-red-500/10"
                                        >
                                            <Trash2 size={14} />
                                            Delete
                                        </button>

                                    </div>

                                </div>
                            );

                        })}

                    </div>
                </div>
            )}

            {/* Delete confirmation dialog */}
            {deletingService && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">

                    <div className="w-full max-w-md rounded-xl border border-slate-700 bg-slate-900 p-6">

                        <div className="flex items-center gap-3">

                            <div className="rounded-full bg-red-500/10 p-3">
                                <Trash2 className="text-red-400" size={22} />
                            </div>

                            <h3 className="text-lg font-semibold text-white">
                                Delete Service?
                            </h3>

                        </div>

                        <p className="mt-4 text-sm text-slate-400">
                            Are you sure you want to delete{" "}
                            <span className="font-semibold text-white">
                                {deletingService.name}
                            </span>
                            ? This action cannot be undone.
                        </p>

                        <div className="mt-6 flex justify-end gap-3">

                            <button
                                type="button"
                                onClick={() => setDeletingService(null)}
                                disabled={deleting}
                                className="rounded-lg border border-slate-700 px-4 py-2 text-slate-300 hover:bg-slate-800 disabled:opacity-50"
                            >
                                Cancel
                            </button>

                            <button
                                type="button"
                                onClick={handleDelete}
                                disabled={deleting}
                                className="rounded-lg bg-red-600 px-4 py-2 text-white hover:bg-red-500 disabled:opacity-50"
                            >
                                {deleting ? "Deleting..." : "Delete Service"}
                            </button>

                        </div>

                    </div>
                </div>
            )}

        </div>
    );

}

export default Services;
