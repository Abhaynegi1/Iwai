"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Sparkles, Calendar, Sliders, Clock } from "lucide-react";
import { api } from "../../../lib/api";
import { Button } from "../../../components/ui/Button";
import { Input } from "../../../components/ui/Input";
import { Card } from "../../../components/ui/Card";
import { DatePicker } from "../../../components/ui/DatePicker";

const formatDateToYMD = (d: Date) => {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

export default function NewEventPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form states with sensible defaults
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  
  // Date states (pure dates, automatically cover end-of-day)
  const todayStr = formatDateToYMD(new Date());
  const tomorrowDate = new Date();
  tomorrowDate.setDate(tomorrowDate.getDate() + 1);
  const tomorrowStr = formatDateToYMD(tomorrowDate);

  const [isMultiDay, setIsMultiDay] = useState(false);
  const [startDateStr, setStartDateStr] = useState(todayStr);
  const [endDateStr, setEndDateStr] = useState(tomorrowStr);
  const [validUntilStr, setValidUntilStr] = useState("");
  
  const [maxPhotosPerGuest, setMaxPhotosPerGuest] = useState(50);
  const [maxTotalPhotos, setMaxTotalPhotos] = useState(250);
  const [isGuestUploadEnabled, setIsGuestUploadEnabled] = useState(true);
  const [isPublicGallery, setIsPublicGallery] = useState(true);

  const handleStartDateChange = (newStart: string) => {
    setStartDateStr(newStart);
    if (isMultiDay && endDateStr && newStart > endDateStr) {
      setEndDateStr(newStart);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!startDateStr) {
      setError("Please select an event date.");
      return;
    }

    const [sYear, sMonth, sDay] = startDateStr.split("-").map(Number);
    const effectiveEndStr = isMultiDay ? (endDateStr || startDateStr) : startDateStr;
    const [eYear, eMonth, eDay] = effectiveEndStr.split("-").map(Number);

    const startDate = new Date(sYear, sMonth - 1, sDay, 0, 0, 0, 0);
    const endDate = new Date(eYear, eMonth - 1, eDay, 23, 59, 59, 999);

    if (endDate <= startDate) {
      setError("Event end date must be on or after the start date.");
      return;
    }

    let validUntilIso: string | undefined = undefined;
    if (validUntilStr) {
      const [vYear, vMonth, vDay] = validUntilStr.split("-").map(Number);
      const validUntilDate = new Date(vYear, vMonth - 1, vDay, 23, 59, 59, 999);
      if (validUntilDate < startDate) {
        setError("Upload deadline must be on or after the event start date.");
        return;
      }
      validUntilIso = validUntilDate.toISOString();
    }

    setLoading(true);

    try {
      const payload = {
        name: name.trim(),
        description: description.trim() || undefined,
        location: location.trim() || undefined,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
        startsAt: startDate.toISOString(),
        endsAt: endDate.toISOString(),
        validUntil: validUntilIso,
        maxPhotosPerGuest: Number(maxPhotosPerGuest),
        maxTotalPhotos: Number(maxTotalPhotos),
        isGuestUploadEnabled,
        isPublicGallery,
      };

      const res = await api.events.create(payload);
      if (res.success && res.data) {
        router.push(`/events/${res.data.id}`);
      }
    } catch (err: unknown) {
      setError((err as Error)?.message || "Failed to create event. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto py-6 space-y-6">
      {/* Back button */}
      <div>
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-sm text-ink-secondary hover:text-ink transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Dashboard
        </Link>
      </div>

      <div className="border-b border-warm-300 pb-5">
        <h1 className="text-3xl font-bold tracking-tight text-ink font-serif">
          Create a New Celebration
        </h1>
        <p className="mt-1 text-sm text-ink-secondary">
          Configure your event details and photo limits. You will immediately receive a unique 6-character code and printable QR flyer.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-coral/30 bg-coral/10 p-4 text-sm text-coral">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-8">
        {/* Core Event Details */}
        <Card className="space-y-5 bg-surface">
          <div className="flex items-center gap-2 border-b border-warm-300 pb-3">
            <Sparkles className="h-5 w-5 text-forest" />
            <h2 className="text-base font-bold text-ink font-serif">Event Information</h2>
          </div>

          <Input
            label="Event Name"
            required
            placeholder="e.g. Sarah & David's Wedding Celebration"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />

          <div className="w-full flex flex-col gap-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-ink-secondary">
              Description (Optional)
            </label>
            <textarea
              rows={3}
              placeholder="A short note for your guests, welcome message, or event instructions..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-xl bg-surface border border-warm-300 px-3.5 py-2.5 text-sm text-ink placeholder-ink-muted transition duration-150 focus:border-forest focus:outline-none focus:ring-1 focus:ring-forest"
            />
          </div>

          <Input
            label="Venue or Location (Optional)"
            placeholder="e.g. Grand Vista Resort, Napa Valley"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
          />
        </Card>

        {/* Schedule */}
        <Card className="space-y-5 bg-surface">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-warm-300 pb-3">
            <div className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-emerald" />
              <h2 className="text-base font-bold text-ink font-serif">Date & Schedule</h2>
            </div>

            {/* Single vs Multi-Day Toggle */}
            <div className="flex items-center bg-warm-200/80 p-1 rounded-xl border border-warm-300 text-xs self-start sm:self-auto">
              <button
                type="button"
                onClick={() => setIsMultiDay(false)}
                className={`px-3 py-1 rounded-lg font-semibold transition-all ${
                  !isMultiDay
                    ? "bg-surface text-forest shadow-sm"
                    : "text-ink-secondary hover:text-ink"
                }`}
              >
                Single Day
              </button>
              <button
                type="button"
                onClick={() => setIsMultiDay(true)}
                className={`px-3 py-1 rounded-lg font-semibold transition-all ${
                  isMultiDay
                    ? "bg-surface text-forest shadow-sm"
                    : "text-ink-secondary hover:text-ink"
                }`}
              >
                Multi-Day Range
              </button>
            </div>
          </div>

          {/* Date Picker Fields */}
          {!isMultiDay ? (
            <div className="space-y-3">
              <DatePicker
                label="Event Date"
                required
                value={startDateStr}
                onChange={handleStartDateChange}
                placeholder="Choose celebration date"
              />
              <div className="flex items-center gap-2 text-xs text-ink-secondary bg-warm-100 p-2.5 rounded-xl border border-warm-300">
                <Clock className="h-4 w-4 text-emerald shrink-0" />
                <span>Event runs the entire day through <strong>11:59 PM (End of Day)</strong>.</span>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <DatePicker
                  label="Event Starts On"
                  required
                  value={startDateStr}
                  onChange={handleStartDateChange}
                  placeholder="Start date"
                  rangeStart={startDateStr}
                  rangeEnd={endDateStr}
                />
                <DatePicker
                  label="Event Ends On"
                  required
                  value={endDateStr}
                  onChange={(d) => setEndDateStr(d)}
                  minDate={startDateStr}
                  placeholder="End date"
                  rangeStart={startDateStr}
                  rangeEnd={endDateStr}
                />
              </div>
              <div className="flex items-center gap-2 text-xs text-ink-secondary bg-warm-100 p-2.5 rounded-xl border border-warm-300">
                <Clock className="h-4 w-4 text-emerald shrink-0" />
                <span>Uploads stay active through <strong>11:59 PM</strong> on the closing date.</span>
              </div>
            </div>
          )}

          {/* Upload Deadline */}
          <div className="pt-3 border-t border-warm-300/80 space-y-2">
            <DatePicker
              label="Upload Deadline (Optional)"
              value={validUntilStr}
              onChange={(d) => setValidUntilStr(d)}
              minDate={isMultiDay ? endDateStr : startDateStr}
              placeholder="No deadline (Open indefinitely)"
              hint="Stop accepting new guest uploads at 11:59 PM on this date. Guests can still view the gallery afterwards."
            />
          </div>
        </Card>

        {/* Quotas & Gallery Controls */}
        <Card className="space-y-5 bg-surface">
          <div className="flex items-center gap-2 border-b border-warm-300 pb-3">
            <Sliders className="h-5 w-5 text-[#B86B14]" />
            <h2 className="text-base font-bold text-ink font-serif">Photo Quotas & Controls</h2>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Max Photos Per Guest"
              type="number"
              min={1}
              max={500}
              required
              value={maxPhotosPerGuest}
              onChange={(e) => setMaxPhotosPerGuest(Number(e.target.value))}
              hint="Cap how many photos each guest can upload"
            />
            <Input
              label="Total Event Photo Quota"
              type="number"
              min={10}
              max={5000}
              required
              value={maxTotalPhotos}
              onChange={(e) => setMaxTotalPhotos(Number(e.target.value))}
              hint="Maximum total photos stored for this event"
            />
          </div>

          <div className="pt-3 border-t border-warm-300 space-y-4">
            <label className="flex items-start gap-3 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={isGuestUploadEnabled}
                onChange={(e) => setIsGuestUploadEnabled(e.target.checked)}
                className="mt-1 h-4 w-4 rounded border-warm-300 text-forest focus:ring-forest"
              />
              <div>
                <p className="text-sm font-medium text-ink">
                  Allow Guest Uploads
                </p>
                <p className="text-xs text-ink-secondary">
                  Guests with the QR code or link can immediately upload photos from their devices.
                </p>
              </div>
            </label>

            <label className="flex items-start gap-3 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={isPublicGallery}
                onChange={(e) => setIsPublicGallery(e.target.checked)}
                className="mt-1 h-4 w-4 rounded border-warm-300 text-forest focus:ring-forest"
              />
              <div>
                <p className="text-sm font-medium text-ink">
                  Shared Public Gallery
                </p>
                <p className="text-xs text-ink-secondary">
                  Guests can view the live gallery feed and relive memories uploaded by others.
                </p>
              </div>
            </label>
          </div>
        </Card>

        {/* Submit */}
        <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-3 pt-4">
          <Link href="/dashboard" className="w-full sm:w-auto">
            <Button variant="ghost" type="button" className="w-full sm:w-auto justify-center">
              Cancel
            </Button>
          </Link>
          <Button
            variant="primary"
            size="lg"
            type="submit"
            isLoading={loading}
            className="w-full sm:w-auto justify-center"
          >
            Create Event &amp; Generate QR
          </Button>
        </div>
      </form>
    </div>
  );
}
